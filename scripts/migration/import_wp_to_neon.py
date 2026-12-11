"""Import the WordPress MySQL dump (phpMyAdmin format) into Neon PostgreSQL, schema `wordpress`.

- Table prefix `wp_538a36d31c_` is stripped (wp_538a36d31c_posts -> wordpress.posts).
- MySQL types are mapped to PostgreSQL; zero dates ('0000-00-00 ...') become NULL; NUL bytes are stripped.
- Columns are nullable (archive copy); primary keys are preserved.
- Re-runnable: drops and recreates ONLY the `wordpress` schema. The app's `public` schema is never touched.

Usage:  python -I scripts/migration/import_wp_to_neon.py [--dry-run]
Reads DATABASE_URL_UNPOOLED from web/.env.local. Prints a per-table verification summary.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
DUMP = next(ROOT.glob("*.sql"))
SCHEMA = "wordpress"
PREFIX = re.compile(r"^wp_[0-9a-f]+_")
DRY = "--dry-run" in sys.argv


def env(name):
    for line in (ROOT / "web" / ".env.local").read_text().splitlines():
        if line.startswith(name + "="):
            return line.split("=", 1)[1].strip()
    raise SystemExit(f"{name} missing in web/.env.local")


def pg_type(mysql: str) -> str:
    t = mysql.lower()
    base = re.match(r"[a-z]+", t).group(0)
    if base in ("tinyint", "smallint"):
        return "smallint"
    if base in ("mediumint", "int", "integer"):
        return "bigint" if "unsigned" in t else "integer"
    if base == "bigint":
        return "numeric(20)" if "unsigned" in t else "bigint"
    if base in ("decimal", "numeric"):
        m = re.search(r"\((\d+),\s*(\d+)\)", t)
        return f"numeric({m.group(1)},{m.group(2)})" if m else "numeric"
    if base in ("float", "double", "real"):
        return "double precision"
    if base in ("datetime", "timestamp"):
        return "timestamp"
    if base == "date":
        return "date"
    if base == "time":
        return "time"
    if base == "year":
        return "integer"
    return "text"  # char/varchar/*text/enum/set/json/blob/binary/bit


def ident(name: str) -> str:
    return '"' + name.replace('"', '""') + '"'


def parse_tables(sql: str):
    tables = {}
    for m in re.finditer(r"CREATE TABLE `([^`]+)` \((.*?)\n\)[^;]*;", sql, re.S):
        cols = []
        for line in m.group(2).splitlines():
            cm = re.match(r"\s*`([^`]+)`\s+(.+?),?$", line)
            if cm:
                cols.append((cm.group(1), pg_type(cm.group(2))))
        tables[m.group(1)] = {"cols": cols, "pk": None, "rows": []}
    for m in re.finditer(r"ALTER TABLE `([^`]+)`\s*\n\s*ADD PRIMARY KEY \(([^)]+)\)", sql):
        if m.group(1) in tables:
            tables[m.group(1)]["pk"] = [c.strip(" `") for c in m.group(2).split(",")]
    return tables


ESC = {"0": "", "n": "\n", "r": "\r", "t": "\t", "Z": "\x1a", "b": "\b"}


def parse_values(sql: str, i: int):
    """Parse `(..),(..);` starting at index i. Returns (rows, index after ';')."""
    rows, n = [], len(sql)
    while i < n:
        c = sql[i]
        if c == ";":
            return rows, i + 1
        if c != "(":
            i += 1
            continue
        i += 1
        row = []
        while True:
            while sql[i] in " \n\r\t":
                i += 1
            c = sql[i]
            if c == "'":
                i += 1
                buf = []
                while True:
                    j = sql.find("'", i)
                    k = sql.find("\\", i)
                    if k != -1 and k < j:
                        buf.append(sql[i:k])
                        e = sql[k + 1]
                        buf.append(ESC.get(e, e))
                        i = k + 2
                        continue
                    if sql[j + 1:j + 2] == "'":  # '' escaped quote
                        buf.append(sql[i:j] + "'")
                        i = j + 2
                        continue
                    buf.append(sql[i:j])
                    i = j + 1
                    break
                row.append("".join(buf).replace("\x00", ""))
            else:
                j = i
                while sql[j] not in ",)":
                    j += 1
                tok = sql[i:j].strip()
                row.append(None if tok.upper() == "NULL" else tok)
                i = j
            while sql[i] in " \n\r\t":
                i += 1
            if sql[i] == ",":
                i += 1
                continue
            if sql[i] == ")":
                i += 1
                break
        rows.append(row)
    return rows, i


def clean(value, typ):
    if value is None:
        return None
    if typ in ("timestamp", "date") and value.startswith("0000-00-00"):
        return None
    if typ in ("timestamp", "date", "time") and value == "":
        return None
    return value


def main():
    sql = DUMP.read_text(encoding="utf-8", errors="replace")
    tables = parse_tables(sql)
    for m in re.finditer(r"INSERT INTO `([^`]+)` \(([^)]*)\) VALUES", sql):
        t = tables[m.group(1)]
        cols = [c.strip(" `") for c in m.group(2).split(",")]
        rows, _ = parse_values(sql, m.end())
        order = [cols.index(c) for c, _ in t["cols"]]
        t["rows"].extend([r[k] for k in order] for r in rows)
    total = sum(len(t["rows"]) for t in tables.values())
    print(f"Parsed {len(tables)} tables, {total} rows from {DUMP.name}")
    if DRY:
        return

    import psycopg
    with psycopg.connect(env("DATABASE_URL_UNPOOLED"), autocommit=False) as conn:
        cur = conn.cursor()
        cur.execute(f"DROP SCHEMA IF EXISTS {SCHEMA} CASCADE")
        cur.execute(f"CREATE SCHEMA {SCHEMA}")
        cur.execute(f"COMMENT ON SCHEMA {SCHEMA} IS 'Read-only archive of the original WordPress database (source for migration). Not used by the live app.'")
        for name, t in tables.items():
            tname = f"{SCHEMA}.{ident(PREFIX.sub('', name))}"
            coldefs = [f"{ident(c)} {typ}" for c, typ in t["cols"]]
            if t["pk"]:
                coldefs.append("PRIMARY KEY (" + ", ".join(ident(c) for c in t["pk"]) + ")")
            cur.execute(f"CREATE TABLE {tname} ({', '.join(coldefs)})")
            if t["rows"]:
                types = [typ for _, typ in t["cols"]]
                with cur.copy(f"COPY {tname} FROM STDIN") as cp:
                    for r in t["rows"]:
                        cp.write_row([clean(v, types[k]) for k, v in enumerate(r)])
        conn.commit()

        bad = 0
        for name, t in tables.items():
            cur.execute(f"SELECT count(*) FROM {SCHEMA}.{ident(PREFIX.sub('', name))}")
            got = cur.fetchone()[0]
            if got != len(t["rows"]):
                bad += 1
                print(f"MISMATCH {name}: dump {len(t['rows'])} vs neon {got}")
        print(f"Verified {len(tables)} tables: {len(tables) - bad} match, {bad} mismatched")
        for tn in ("posts", "postmeta", "options", "terms", "term_taxonomy", "term_relationships", "users"):
            cur.execute(f"SELECT count(*) FROM {SCHEMA}.{tn}")
            print(f"  wordpress.{tn}: {cur.fetchone()[0]} rows")


if __name__ == "__main__":
    main()
