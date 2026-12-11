"""Discover live URLs of https://dougsilton.com via robots.txt, sitemaps and WP REST API; HEAD-check status.

Usage: python -I scripts/audit/discover_urls.py
Writes data/audit/live/{robots.txt,sitemaps/*.xml,rest_*.json} and data/manifests/urls.json. Prints summary.
Polite: sequential requests with a delay; cached files are reused unless --refresh.
"""
import json, re, sys, time, pathlib, urllib.request, urllib.error

BASE = "https://dougsilton.com"
ROOT = pathlib.Path(__file__).resolve().parents[2]
LIVE = ROOT / "data" / "audit" / "live"
(LIVE / "sitemaps").mkdir(parents=True, exist_ok=True)
UA = {"User-Agent": "Mozilla/5.0 (site-migration-audit)"}
REFRESH = "--refresh" in sys.argv


def get(url, cache=None):
    if cache and cache.exists() and not REFRESH:
        return 200, cache.read_text(encoding="utf-8", errors="replace")
    time.sleep(0.6)
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30)
        body = r.read().decode("utf-8", "replace")
        code = r.status
    except urllib.error.HTTPError as e:
        code, body = e.code, ""
    except Exception as e:  # network error
        return 0, str(e)
    if cache and code == 200:
        cache.write_text(body, encoding="utf-8")
    return code, body


def status(url):
    time.sleep(0.4)
    req = urllib.request.Request(url, headers=UA, method="GET")

    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a, **k):
            return None
    try:
        r = urllib.request.build_opener(NoRedirect).open(req, timeout=30)
        return r.status, None
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Location")
    except Exception as e:
        return 0, str(e)[:80]


def main():
    code, robots = get(BASE + "/robots.txt", LIVE / "robots.txt")
    print("robots.txt:", code)
    sitemaps = re.findall(r"(?im)^sitemap:\s*(\S+)", robots) or [BASE + "/wp-sitemap.xml", BASE + "/sitemap_index.xml"]
    urls, seen, queue = {}, set(), list(sitemaps)
    while queue:
        sm = queue.pop(0)
        if sm in seen:
            continue
        seen.add(sm)
        name = re.sub(r"[^a-z0-9]+", "_", sm.lower().split("//", 1)[-1])[:120] + ".xml"
        c, body = get(sm, LIVE / "sitemaps" / name)
        print("sitemap", c, sm)
        for loc in re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", body):
            loc = loc.replace("&amp;", "&")
            if loc.endswith(".xml") or "sitemap" in loc.rsplit("/", 1)[-1]:
                queue.append(loc)
            else:
                urls.setdefault(loc, {"url": loc, "sources": []})["sources"].append("sitemap")
    for kind in ("pages", "pt-portfolio", "posts"):
        page = 1
        while True:
            c, body = get(f"{BASE}/wp-json/wp/v2/{kind}?per_page=100&page={page}&_fields=id,link,slug,parent,title",
                          LIVE / f"rest_{kind}_{page}.json")
            if c != 200:
                print("REST", kind, c)
                break
            try:
                data = json.loads(body)
            except ValueError:
                print("REST", kind, "non-JSON")
                break
            for d in data:
                urls.setdefault(d["link"], {"url": d["link"], "sources": []})["sources"].append("rest:" + kind)
                urls[d["link"]]["wp_id"] = d["id"]
            print("REST", kind, "page", page, len(data))
            if len(data) < 100:
                break
            page += 1
    for u in urls.values():
        u["status"], u["location"] = status(u["url"])
    out = sorted(urls.values(), key=lambda x: x["url"])
    (ROOT / "data" / "manifests" / "urls.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
    from collections import Counter
    print("URLs:", len(out), "| status:", dict(Counter(u["status"] for u in out)))


if __name__ == "__main__":
    main()
