"""Element-level layout comparison: live dougsilton.com vs the new site.

Both sites carry the same Elementor element ids (`data-id`), so every element can be matched 1:1.
For each page and viewport it records the document box of every element, then reports the
*innermost* elements whose size / visibility / position-within-parent differs (root causes, not the
containers that merely grow because a child grew). Full-page screenshots go next to the JSON.

  python scripts/qa/compare_layout.py [--new https://doug-silton-re.vercel.app] [--only /dance/,/about/]
Outputs: data/cache/qa/layout.json, data/cache/qa/<viewport>/<slug>-{live,new}.jpg, summary on stdout.
"""
import asyncio, json, re, sys, pathlib
sys.stdout.reconfigure(encoding="utf-8")
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "data/cache/qa"
LIVE = "https://dougsilton.com"
NEW = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--new=")), "https://doug-silton-re.vercel.app")
ONLY = next((a.split("=", 1)[1].split(",") for a in sys.argv if a.startswith("--only=")), None)
VIEWPORTS = {"desktop": (1440, 900), "mobile": (390, 844)}
TOL = 4  # px

COLLECT = r"""() => {
  const out = {}; const sy = window.scrollY;
  for (const e of document.querySelectorAll('.elementor-element[data-id]')) {
    const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    const p = e.parentElement && e.parentElement.closest('.elementor-element[data-id]');
    const type = (e.className.match(/elementor-widget-([\w-]+)/g) || []).filter(x => !/__width|--/.test(x)).pop() || (e.classList.contains('e-con') ? 'container' : '?');
    out[e.dataset.id] = {x: Math.round(r.x), y: Math.round(r.y + sy), w: Math.round(r.width), h: Math.round(r.height),
      vis: c.display !== 'none' && c.visibility !== 'hidden' && r.width > 0 && r.height > 0,
      parent: p ? p.dataset.id : null, type: type.replace('elementor-widget-', ''),
      text: (e.innerText || '').trim().slice(0, 40).replace(/\s+/g, ' ')};
  }
  return {els: out, height: document.documentElement.scrollHeight};
}"""


async def snap(ctx, url, shot):
    page = await ctx.new_page()
    try:
        await page.goto(url, wait_until="load", timeout=60000)
        try:
            await page.wait_for_function("() => { const p = document.querySelector('.preloader'); return !p || getComputedStyle(p).display === 'none' || getComputedStyle(p).opacity === '0' }", timeout=12000)
        except Exception:
            pass
        # scroll through the page so lazy media load, then back to top
        h = await page.evaluate("document.documentElement.scrollHeight")
        for y in range(0, h, 700):
            await page.evaluate(f"window.scrollTo(0,{y})")
            await page.wait_for_timeout(120)
        await page.evaluate("window.scrollTo(0,0)")
        await page.wait_for_timeout(1200)
        # neutralise things that legitimately differ between runs
        await page.add_style_tag(content=".gdpr-modal-block,#cookie-notice{display:none!important}")
        data = await page.evaluate(COLLECT)
        await page.screenshot(path=str(shot), full_page=True, type="jpeg", quality=55)
        return data
    finally:
        await page.close()


def diff(live, new):
    L, N = live["els"], new["els"]
    bad = {}
    for k, a in L.items():
        b = N.get(k)
        if b is None:
            if a["vis"]:
                bad[k] = "missing on new"
            continue
        if a["vis"] != b["vis"]:
            bad[k] = f"visible live={a['vis']} new={b['vis']}"
            continue
        if not a["vis"]:
            continue
        msgs = []
        if abs(a["w"] - b["w"]) > TOL: msgs.append(f"w {a['w']}→{b['w']}")
        if abs(a["h"] - b["h"]) > TOL: msgs.append(f"h {a['h']}→{b['h']}")
        pa, pb = L.get(a["parent"]), N.get(a["parent"]) if a["parent"] else (None, None)
        if a["parent"] and pa and pb:
            dxa, dya, dxb, dyb = a["x"] - pa["x"], a["y"] - pa["y"], b["x"] - pb["x"], b["y"] - pb["y"]
            if abs(dxa - dxb) > TOL: msgs.append(f"dx {dxa}→{dxb}")
            if abs(dya - dyb) > TOL: msgs.append(f"dy {dya}→{dyb}")
        if msgs:
            bad[k] = ", ".join(msgs)
    for k, b in N.items():
        if k not in L and b["vis"]:
            bad[k] = "extra on new"
    # keep innermost: drop elements that have a differing descendant (size diffs cascade upwards)
    parents = {k: (L.get(k) or N.get(k))["parent"] for k in bad}
    has_bad_child = set()
    for k in bad:
        p = parents[k]
        while p:
            has_bad_child.add(p)
            p = (L.get(p) or N.get(p) or {}).get("parent")
    roots = []
    for k, m in bad.items():
        if k in has_bad_child and not m.startswith(("visible", "missing", "extra")):
            continue
        e = L.get(k) or N.get(k)
        roots.append({"id": k, "type": e["type"], "text": e["text"], "issue": m, "live": L.get(k), "new": N.get(k)})
    return roots


async def main():
    urls = json.load(open(ROOT / "data/manifests/urls.json", encoding="utf-8"))
    paths = sorted({re.sub(r"^https://dougsilton\.com", "", u["url"]) or "/" for u in urls if u.get("status") == 200})
    if ONLY:
        paths = [p for p in paths if p in ONLY]
    # only pages that exist on the new site (WP demo pages were deliberately not migrated)
    import urllib.request, urllib.error
    def status(p):
        try:
            return urllib.request.urlopen(urllib.request.Request(NEW + p, method="HEAD"), timeout=30).status
        except urllib.error.HTTPError as e:
            return e.code
    skipped = [p for p in paths if status(p) != 200]
    paths = [p for p in paths if p not in skipped]
    print("skipped (not on new site):", skipped, flush=True)
    # resumable: keep finished pages unless --fresh
    store = OUT / "layout.json"
    results = {} if "--fresh" in sys.argv or ONLY or not store.exists() else json.loads(store.read_text(encoding="utf-8"))
    sem = asyncio.Semaphore(3)
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(args=["--disable-http2"])  # this network resets Chromium HTTP/2 to Vercel

        async def one(vp, path):
            w, h = VIEWPORTS[vp]
            slug = path.strip("/").replace("/", "__") or "home"
            (OUT / vp).mkdir(parents=True, exist_ok=True)
            if path in results.get(vp, {}) and "error" not in results[vp][path]:
                return
            async with sem:
                ctx = await browser.new_context(viewport={"width": w, "height": h}, is_mobile=(vp == "mobile"), has_touch=(vp == "mobile"))
                try:
                    live = await snap(ctx, LIVE + path, OUT / vp / f"{slug}-live.jpg")
                    new = await snap(ctx, NEW + path, OUT / vp / f"{slug}-new.jpg")
                    r = {"height_live": live["height"], "height_new": new["height"], "issues": diff(live, new)}
                except Exception as e:
                    r = {"error": str(e)[:200]}
                finally:
                    try:
                        await ctx.close()
                    except Exception:
                        pass
            results.setdefault(vp, {})[path] = r
            if not ONLY:
                OUT.mkdir(parents=True, exist_ok=True)
                store.write_text(json.dumps(results, indent=1, ensure_ascii=False), encoding="utf-8")
            print(vp, path, r.get("error") or f"{len(r['issues'])} issues, height {r['height_live']}→{r['height_new']}", flush=True)

        await asyncio.gather(*(one(vp, p) for vp in VIEWPORTS for p in paths), return_exceptions=True)
        await browser.close()
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "layout.json").write_text(json.dumps(results, indent=1, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    asyncio.run(main())
