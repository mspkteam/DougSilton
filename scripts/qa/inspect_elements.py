"""Side-by-side DOM/computed-style dump of given Elementor element ids on live vs new.

  python scripts/qa/inspect_elements.py /dance/ 3232605,8542562 [--mobile] [--props=margin-top,...]
"""
import asyncio, json, sys
from playwright.async_api import async_playwright

sys.stdout.reconfigure(encoding="utf-8")
LIVE = "https://dougsilton.com"
NEW = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--new=")), "https://doug-silton-re.vercel.app")
path, ids = sys.argv[1], sys.argv[2].split(",")
mobile = "--mobile" in sys.argv
props = next((a.split("=", 1)[1].split(",") for a in sys.argv if a.startswith("--props=")),
             ["display", "width", "height", "margin", "padding", "font-family", "font-size", "line-height", "letter-spacing", "flex-direction", "align-items", "align-self"])

JS = """([ids, props]) => ids.map(id => {
  const e = document.querySelector(`.elementor-element[data-id="${id}"]`);
  if (!e) return {id, missing: true};
  const walk = (n, d) => d > 3 ? [] : [...n.children].flatMap(c => {
    const cs = getComputedStyle(c), r = c.getBoundingClientRect();
    return [{tag: '  '.repeat(d) + c.tagName.toLowerCase() + (c.className && typeof c.className === 'string' ? '.' + c.className.trim().split(/\\s+/).slice(0, 6).join('.') : ''),
             box: `${Math.round(r.width)}x${Math.round(r.height)}`, css: Object.fromEntries(props.map(p => [p, cs.getPropertyValue(p)]))}, ...walk(c, d + 1)];
  });
  const cs = getComputedStyle(e);
  return {id, cls: e.className, css: Object.fromEntries(props.map(p => [p, cs.getPropertyValue(p)])), tree: walk(e, 0).slice(0, 14)};
})"""


async def grab(b, base):
    ctx = await b.new_context(viewport={"width": 390, "height": 844} if mobile else {"width": 1440, "height": 900}, is_mobile=mobile)
    p = await ctx.new_page()
    await p.goto(base + path, wait_until="load", timeout=60000)
    await p.wait_for_timeout(2500)
    r = await p.evaluate(JS, [ids, props])
    await ctx.close()
    return r


async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--disable-http2"])
        live, new = await asyncio.gather(grab(b, LIVE), grab(b, NEW))
        await b.close()
    for a, n in zip(live, new):
        print(f"\n===== {a['id']}")
        for label, x in (("LIVE", a), ("NEW ", n)):
            if x.get("missing"):
                print(label, "missing"); continue
            print(label, x["cls"][:200])
            print("     ", {k: v for k, v in x["css"].items()})
            for t in x["tree"]:
                diffcss = {k: v for k, v in t["css"].items() if v not in ("normal", "0px", "none", "auto", "")}
                print("     ", t["tag"][:90], t["box"], diffcss)


asyncio.run(main())
