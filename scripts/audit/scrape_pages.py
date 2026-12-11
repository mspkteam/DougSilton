"""Fetch each real page of dougsilton.com once (cached), extract structured data, download same-origin CSS + fonts.

Usage: python scripts/audit/scrape_pages.py [--refresh]
Inputs : data/manifests/urls.json
Outputs: data/cache/html/<slug>.html, data/cache/assets/** (css/fonts/js), data/manifests/pages.json
Prints a short summary only.
"""
import hashlib, html, json, pathlib, re, sys, time, urllib.parse, urllib.request, urllib.error
from html.parser import HTMLParser

BASE = "https://dougsilton.com"
ROOT = pathlib.Path(__file__).resolve().parents[2]
CACHE = ROOT / "data" / "cache"
HTML_DIR, ASSET_DIR = CACHE / "html", CACHE / "assets"
HTML_DIR.mkdir(parents=True, exist_ok=True)
ASSET_DIR.mkdir(parents=True, exist_ok=True)
UA = {"User-Agent": "Mozilla/5.0 (site-migration-audit)"}
REFRESH = "--refresh" in sys.argv
EXCLUDE = re.compile(r"/(agency|blog-horizontal|horizontal|services|recording-studio|contacts-2|shop|cart|checkout|my-account)/$"
                     r"|/(jet-popup|yprm_header_builder|yprm_footer_builder|author)/")


def fetch(url, binary=False):
    time.sleep(0.5)
    r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40)
    data = r.read()
    return data if binary else data.decode("utf-8", "replace")


class Extract(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.d = {"title": "", "meta": {}, "canonical": None, "headings": [], "images": [], "links": [], "iframes": [],
                  "videos": [], "css": [], "js": [], "body_class": ""}
        self._h = None
        self._title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        d = self.d
        if tag == "title":
            self._title = True
        elif tag == "meta" and (a.get("name") or a.get("property")):
            d["meta"][a.get("name") or a.get("property")] = a.get("content", "")
        elif tag == "link" and a.get("rel") == "canonical":
            d["canonical"] = a.get("href")
        elif tag == "link" and a.get("rel") == "stylesheet" and a.get("href"):
            d["css"].append(a["href"])
        elif tag == "script" and a.get("src"):
            d["js"].append(a["src"])
        elif tag == "body":
            d["body_class"] = a.get("class", "")
        elif tag in ("h1", "h2", "h3", "h4", "h5", "h6"):
            self._h = [tag, ""]
        elif tag in ("img", "source"):
            for k in ("src", "data-src", "data-lazy-src", "srcset", "data-srcset"):
                if a.get(k):
                    d["images"].append({"attr": k, "value": a[k], "alt": a.get("alt")})
        elif tag == "a" and a.get("href"):
            d["links"].append(a["href"])
        elif tag == "iframe" and (a.get("src") or a.get("data-src")):
            d["iframes"].append(a.get("src") or a.get("data-src"))
        elif tag == "video":
            d["videos"].append({k: a.get(k) for k in ("src", "poster") if a.get(k)})
        style = a.get("style", "") + " " + a.get("data-background", "") + " " + a.get("data-settings", "")
        for u in re.findall(r"url\(['\"]?([^'\")]+)", style) + re.findall(r'https?:[^"\s]+\.(?:jpe?g|png|webp|gif|svg)', html.unescape(style).replace("\\/", "/")):
            d["images"].append({"attr": "style", "value": u, "alt": None})

    def handle_endtag(self, tag):
        if tag == "title":
            self._title = False
        elif self._h and tag == self._h[0]:
            txt = re.sub(r"\s+", " ", self._h[1]).strip()
            if txt:
                self.d["headings"].append([self._h[0], txt])
            self._h = None

    def handle_data(self, data):
        if self._title:
            self.d["title"] += data
        if self._h:
            self._h[1] += data


def slug_of(url):
    p = urllib.parse.urlparse(url).path.strip("/")
    return p.replace("/", "__") or "home"


def local_asset(url):
    u = urllib.parse.urlparse(url)
    return ASSET_DIR / u.path.lstrip("/")


def download_css_and_fonts(css_urls):
    done = failed = 0
    seen = set()
    queue = [u for u in css_urls]
    while queue:
        url = queue.pop(0)
        clean = url.split("#")[0]
        if clean in seen or urllib.parse.urlparse(clean).netloc not in ("dougsilton.com", "www.dougsilton.com"):
            continue
        seen.add(clean)
        dest = local_asset(clean.split("?")[0])
        try:
            if not dest.exists() or REFRESH:
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(fetch(clean, binary=True))
            done += 1
        except Exception:
            failed += 1
            continue
        if dest.suffix == ".css":
            text = dest.read_text("utf-8", "replace")
            for ref in re.findall(r"url\(['\"]?([^'\")]+)", text):
                if ref.startswith("data:"):
                    continue
                full = urllib.parse.urljoin(clean, ref)
                if re.search(r"\.(woff2?|ttf|eot|otf|css)(\?|$)", full):
                    queue.append(full)
    return done, failed, len(seen)


def main():
    urls = [u["url"] for u in json.loads((ROOT / "data/manifests/urls.json").read_text()) if not EXCLUDE.search(u["url"])]
    pages, all_css = [], []
    for url in urls:
        f = HTML_DIR / (slug_of(url) + ".html")
        if not f.exists() or REFRESH:
            f.write_text(fetch(url), encoding="utf-8")
        raw = f.read_text("utf-8")
        p = Extract()
        p.feed(raw)
        d = p.d
        d["title"] = d["title"].strip()
        internal = sorted({l.split("#")[0] for l in d["links"] if l.startswith(BASE) and "/wp-" not in l})
        external = sorted({l for l in d["links"] if l.startswith("http") and not l.startswith(BASE)})
        imgs = []
        for i in d["images"]:
            for part in i["value"].split(","):
                u = part.strip().split(" ")[0]
                if u and not u.startswith("data:"):
                    imgs.append(urllib.parse.urljoin(url, html.unescape(u)))
        all_css += d["css"]
        pages.append({
            "url": url, "slug": slug_of(url), "html_file": str(f.relative_to(ROOT)), "sha1": hashlib.sha1(raw.encode()).hexdigest(),
            "title": d["title"], "description": d["meta"].get("description"), "og": {k: v for k, v in d["meta"].items() if k.startswith("og:")},
            "robots": d["meta"].get("robots"), "canonical": d["canonical"], "headings": d["headings"],
            "images": sorted(set(imgs)), "internal_links": internal, "external_links": external,
            "iframes": d["iframes"], "videos": d["videos"], "body_class": d["body_class"],
            "php_notices": len(re.findall(r"<b>(?:Warning|Notice|Deprecated|Fatal error)</b>:", raw)),
            "spam_links": len(re.findall(r"casino|gambl|vox-cas", raw, re.I)),
            "migration_status": "not started", "testing_status": "not started",
        })
    (ROOT / "data/manifests/pages.json").write_text(json.dumps(pages, indent=1), encoding="utf-8")
    ok, bad, total = download_css_and_fonts(all_css)
    print(f"pages: {len(pages)} | css+fonts downloaded {ok}/{total} (failed {bad})")
    print("pages with PHP notices:", [p["slug"] for p in pages if p["php_notices"]])
    print("pages with spam terms:", [p["slug"] for p in pages if p["spam_links"]])
    print("unique images referenced:", len({i for p in pages for i in p["images"]}))
    print("iframes (videos/embeds):", len({i for p in pages for i in p["iframes"]}))
    ext = sorted({urllib.parse.urlparse(l).netloc for p in pages for l in p["external_links"]})
    print("external domains:", ext)


if __name__ == "__main__":
    main()
