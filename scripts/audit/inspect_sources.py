"""Summarise WordPress source exports (WXR + SQL dump + uploads.zip) without loading them into AI context.

Usage: python -I scripts/audit/inspect_sources.py
Writes: data/audit/wxr_items.json, data/audit/sql_summary.json, data/audit/uploads_listing.json (git-ignored)
Prints a short summary only.
"""
import json, re, sys, zipfile, collections, pathlib
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "data" / "audit"
OUT.mkdir(parents=True, exist_ok=True)
SPAM = re.compile(r"casino|gambl|slot[s ]|poker|betting|viagra|cialis|payday|bonus code", re.I)

NS = {
    "wp": "http://wordpress.org/export/1.2/",
    "content": "http://purl.org/rss/1.0/modules/content/",
    "excerpt": "http://wordpress.org/export/1.2/excerpt/",
}


def wxr():
    f = next(ROOT.glob("*.WordPress.*.xml"))
    items = []
    for _, el in ET.iterparse(f, events=("end",)):
        if el.tag != "item":
            continue
        g = lambda p: (el.findtext(p, default="", namespaces=NS) or "").strip()
        meta = {}
        for m in el.findall("wp:postmeta", NS):
            k = m.findtext("wp:meta_key", default="", namespaces=NS)
            v = m.findtext("wp:meta_value", default="", namespaces=NS)
            if k in ("_wp_attached_file", "_thumbnail_id", "_wp_page_template", "_elementor_edit_mode",
                     "_yoast_wpseo_title", "_yoast_wpseo_metadesc", "_menu_item_object_id",
                     "_menu_item_url", "_menu_item_menu_item_parent", "_menu_item_type", "_menu_item_object"):
                meta[k] = v
            elif k == "_elementor_data":
                meta["_elementor_data_len"] = len(v)
        content = g("content:encoded")
        cats = [(c.get("domain"), c.get("nicename"), c.text) for c in el.findall("category")]
        items.append({
            "id": int(g("wp:post_id") or 0), "type": g("wp:post_type"), "status": g("wp:status"),
            "title": g("title"), "slug": g("wp:post_name"), "link": g("link"), "parent": int(g("wp:post_parent") or 0),
            "menu_order": int(g("wp:menu_order") or 0), "date": g("wp:post_date"),
            "attachment_url": g("wp:attachment_url"), "content_len": len(content),
            "spam_hits": len(SPAM.findall(content + " " + g("title"))), "terms": cats, "meta": meta,
        })
        el.clear()
    (OUT / "wxr_items.json").write_text(json.dumps(items, indent=1), encoding="utf-8")
    return items


def sql():
    f = next(ROOT.glob("*.sql"))
    tables = collections.Counter()
    create = []
    spam_lines = 0
    opts = {}
    want = ("siteurl", "home", "template", "stylesheet", "active_plugins", "permalink_structure", "blogname",
            "blogdescription", "show_on_front", "page_on_front", "page_for_posts")
    ins = re.compile(r"INSERT INTO `([^`]+)`")
    with open(f, encoding="utf-8", errors="replace") as fh:
        for line in fh:
            m = ins.match(line)
            if m:
                t = m.group(1)
                tables[t] += line.count("),(") + 1
                if t.endswith("_options"):
                    for k in want:
                        mm = re.search(r"\(\d+,'" + k + r"','((?:[^'\\]|\\.)*)'", line)
                        if mm:
                            opts[k] = mm.group(1)[:400]
                if SPAM.search(line):
                    spam_lines += 1
            elif line.startswith("CREATE TABLE"):
                create.append(line.split("`")[1])
    summary = {"tables": create, "row_estimates": dict(tables), "options": opts, "lines_with_spam_terms": spam_lines}
    (OUT / "sql_summary.json").write_text(json.dumps(summary, indent=1), encoding="utf-8")
    return summary


def uploads():
    f = ROOT / "uploads.zip"
    z = zipfile.ZipFile(f)
    def name(i):  # zip entries without the UTF-8 flag are decoded as cp437 by zipfile; recover UTF-8 names
        if i.flag_bits & 0x800:
            return i.filename
        n = i.filename
        try:
            n = n.encode("cp437").decode("utf-8")
        except UnicodeError:
            return n
        try:  # names were double-encoded via the Cyrillic cp866 code page when zipped (e.g. macOS U+202F)
            n = n.encode("cp866").decode("utf-8")
        except UnicodeError:
            pass
        return n
    rows = [{"path": name(i), "zipName": i.filename, "size": i.file_size, "crc": format(i.CRC, "08x")} for i in z.infolist() if not i.is_dir()]
    (OUT / "uploads_listing.json").write_text(json.dumps(rows), encoding="utf-8")
    return rows


if __name__ == "__main__":
    if "--uploads-only" in sys.argv:
        print("uploads files:", len(uploads()))
        raise SystemExit
    items = wxr()
    c = collections.Counter((i["type"], i["status"]) for i in items)
    print("WXR items by type/status:", dict(c))
    print("WXR spam-flagged items:", sum(1 for i in items if i["spam_hits"]))
    s = sql()
    print("SQL tables:", len(s["tables"]), "| prefix sample:", s["tables"][:3])
    big = sorted(s["row_estimates"].items(), key=lambda x: -x[1])[:12]
    print("SQL largest tables (row est):", big)
    print("SQL options:", {k: v[:150] for k, v in s["options"].items()})
    print("SQL INSERT lines containing spam terms:", s["lines_with_spam_terms"])
    u = uploads()
    ext = collections.Counter(pathlib.PurePosixPath(r["path"]).suffix.lower() for r in u)
    print("uploads files:", len(u), "| total MB:", round(sum(r["size"] for r in u) / 1e6), "| by ext:", dict(ext.most_common(15)))
    top = collections.Counter("/".join(r["path"].split("/")[:2]) for r in u)
    print("uploads top dirs:", top.most_common(8))
