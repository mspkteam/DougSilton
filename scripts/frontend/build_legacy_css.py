"""Bundle the live site's stylesheets (theme Novo, Elementor, PT Addons, JetElements, JetFormBuilder, JetPopup)
into web/public/legacy/site.css, in the exact order the live <head> loads them, plus the inline <style> blocks
(global styles, Additional CSS, Novo dynamic CSS). Elementor loads widget stylesheets only on pages that use the
widget (in <head> or <body>), so stylesheets from every cached page are added too: head ones where per-page CSS sits,
body ones after the head (as on live). Per-page Elementor CSS (post-<id>.css) is NOT bundled: it is
generated from Sanity fields at render time. Fonts and images referenced by url() are copied next to it; files
missing from the cache are fetched once from the live site (public assets) or Google Fonts (self-hosted).

Usage: python scripts/frontend/build_legacy_css.py
"""
import pathlib, re, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
CACHE = ROOT / "data/cache/assets"
HTML = ROOT / "data/cache/html/home.html"
OUT = ROOT / "web/public/legacy"
SITE = "https://dougsilton.com"
STAGING = "https://awais.mssoftsites.com/dougsilton/"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36"}
# inline blocks that depend on Elementor/WP JS we do not ship (lazy-load background hiding)
SKIP_INLINE = re.compile(r"e-lazyloaded")
# Roboto / Roboto Slab: on live their url()s point to a dead staging host, so visitors get the fallback sans-serif.
# Not bundled, to match what the live site actually shows (owner may opt in later; see docs/DECISIONS.md).
SKIP_LINK = re.compile(r"/uploads/elementor/css/post-(?!7\.css)\d+\.css|fonts\.googleapis\.com|/google-fonts/css/(montserrat|roboto|robotoslab)\.css")
LINK_RE = re.compile(r"<link[^>]+rel=['\"]stylesheet['\"][^>]*>")


def href_of(tag):
    return re.search(r"href=['\"]([^'\"]+)", tag).group(1)


def other_pages():
    """Stylesheet hrefs used by any cached page but not by the home <head>, split by where they load."""
    home = HTML.read_text(encoding="utf-8", errors="replace")
    seen = {href_of(t).split("?")[0] for t in LINK_RE.findall(home[: home.find("</head>")])}
    head, body = [], []
    for f in sorted(HTML.parent.glob("*.html")):
        h = f.read_text(encoding="utf-8", errors="replace")
        i = h.find("</head>")
        for where, chunk in ((head, h[:i]), (body, h[i:])):
            for t in LINK_RE.findall(chunk):
                href = href_of(t)
                key = href.split("?")[0]
                if key not in seen and not SKIP_LINK.search(href):
                    seen.add(key); where.append(href)
    return head, body


def fetch(url, dest):
    if dest.exists():
        return True
    try:
        req = urllib.request.Request(url, headers=UA)
        data = urllib.request.urlopen(req, timeout=30).read()
    except Exception as e:  # noqa: BLE001
        print("  missing:", url, e)
        return False
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)
    return True


def rewrite_urls(css, rel_dir, report):
    """Resolve url() against the css file's path, copy the target into OUT, return css with /legacy/ urls."""
    def sub(m):
        raw = m.group(2).strip()
        if raw.startswith(("data:", "#")):
            return m.group(0)
        # Elementor's local Google Fonts CSS still points at an old staging host (404 there, 200 on the live
        # domain) - load the same files from the live domain so Roboto actually renders as designed.
        raw = raw.replace(STAGING, SITE + "/")
        clean = raw.split("?")[0].split("#")[0]
        frag = raw[len(clean):] if "#" in raw[len(clean):] else ""
        if clean.startswith(("http://", "https://", "//")):
            full = clean if not clean.startswith("//") else "https:" + clean
            if not full.startswith(SITE):
                report["external"].add(full)
                return m.group(0)
            path = full[len(SITE):].lstrip("/")
        elif clean.startswith("/"):
            path = clean.lstrip("/")
        else:
            path = (pathlib.PurePosixPath(rel_dir) / clean).as_posix()
            parts = []
            for p in path.split("/"):
                if p == "..":
                    parts and parts.pop()
                elif p not in ("", "."):
                    parts.append(p)
            path = "/".join(parts)
        src = CACHE / path
        if not src.exists() and not fetch(f"{SITE}/{path}", src):
            report["missing"].add(path)
            return m.group(0)
        dest = OUT / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        if not dest.exists():
            dest.write_bytes(src.read_bytes())
        return f"url({m.group(1)}/legacy/{path}{frag}{m.group(1)})"

    return re.sub(r"url\(\s*(['\"]?)([^'\")]+)\1\s*\)", sub, css)


def google_fonts(report):
    """Self-host Montserrat (as loaded live: all weights 100-900 + italics, latin)."""
    url = ("https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;"
           "0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap")
    css = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read().decode()
    # keep latin + latin-ext subsets only
    blocks = re.findall(r"/\* ([\w-]+) \*/\s*(@font-face\s*\{[^}]*\})", css)
    out = []
    for subset, block in blocks:
        if subset not in ("latin", "latin-ext"):
            continue
        def sub(m):
            u = m.group(1)
            dest = OUT / "fonts/google" / u.rsplit("/", 1)[-1]
            fetch(u, dest)
            return f"url(/legacy/fonts/google/{dest.name})"
        out.append(re.sub(r"url\((https://fonts\.gstatic\.com[^)]+)\)", sub, block))
    report["fonts"] = len(out)
    return "\n".join(out)


def widget_globals(report):
    """Rules Elementor repeats in every post-<id>.css that are not element-specific (kit default typography and
    colours per widget type, e.g. `.elementor-widget-heading .elementor-heading-title{color:primary}`)."""
    seen, out = set(), []
    for f in sorted((CACHE / "wp-content/uploads/elementor/css").glob("post-*.css")):
        if f.name == "post-7.css":
            continue
        css = f.read_text(encoding="utf-8", errors="replace")
        css = re.sub(r"@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}", "", css)  # media blocks are element-specific
        for sel, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
            sel = sel.strip()
            if "elementor-element-" in sel or not sel.startswith(".elementor-widget-"):
                continue
            rule = f"{sel}{{{body}}}"
            if rule not in seen:
                seen.add(rule); out.append(rule)
    report["globals"] = len(out)
    return "\n".join(out)


def add_link(href, parts, report, note=""):
    path = href.replace(SITE, "").split("?")[0].lstrip("/")
    src = CACHE / path
    if not src.exists() and not fetch(f"{SITE}/{path}", src):
        report["missing"].add(path)
        return
    css = src.read_text(encoding="utf-8", errors="replace")
    parts.append(f"/* {path}{' (' + note + ')' if note else ''} */\n" + rewrite_urls(css, str(pathlib.PurePosixPath(path).parent), report))
    report["files"] += 1


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    head = HTML.read_text(encoding="utf-8", errors="replace")
    head = head[: head.find("</head>")]
    report = {"external": set(), "missing": set(), "files": 0, "inline": 0}
    parts = []
    extra_head, extra_body = other_pages()
    report["extra_head"], report["extra_body"] = len(extra_head), len(extra_body)
    for m in re.finditer(r"<link[^>]+rel=['\"]stylesheet['\"][^>]*>|<style([^>]*)>(.*?)</style>", head, re.S):
        tag = m.group(0)
        if tag.startswith("<link"):
            href = re.search(r"href=['\"]([^'\"]+)", tag).group(1)
            if SKIP_LINK.search(href):
                if "/elementor/css/post-" in href and not report.get("globals"):
                    parts.append("/* elementor widget defaults (kit globals, from post-*.css) */\n" + widget_globals(report))
                    for h in extra_head:
                        add_link(h, parts, report, "head of other pages")
                if "googleapis" in href:
                    parts.append("/* Montserrat (self-hosted) */\n" + google_fonts(report))
                continue
            add_link(href, parts, report)
        else:
            body = m.group(2)
            if SKIP_INLINE.search(body):
                continue
            sid = (re.search(r"id=['\"]([^'\"]+)", m.group(1) or "") or [None, "inline"])[1]
            parts.append(f"/* inline: {sid} */\n" + rewrite_urls(body, "", report))
            report["inline"] += 1
    for h in extra_body:
        add_link(h, parts, report, "body of live pages")
    (OUT / "site.css").write_text("\n".join(parts), encoding="utf-8")
    print({k: (sorted(v) if isinstance(v, set) else v) for k, v in report.items()})


if __name__ == "__main__":
    main()
