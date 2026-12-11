"""Inventory Elementor settings keys actually used (per elType/widgetType) on in-scope content -> data/audit/settings_inventory.json."""
import json, pathlib, collections, psycopg
ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = [l.split("=", 1)[1].strip() for l in open(ROOT / "web/.env.local") if l.startswith("DATABASE_URL_UNPOOLED=")][0]
content = json.loads((ROOT / "data/manifests/content.json").read_text("utf-8"))
DEMO = {"agency","blog-horizontal","horizontal","services","recording-studio","contacts-2","shop","cart","checkout","my-account","home-2","home-3","home-4"}
ids = [int(i["wp_id"]) for i in content if i["status"] == "publish" and i["slug"] not in DEMO]
inv = collections.defaultdict(collections.Counter); n = collections.Counter()
def walk(nodes):
    for el in nodes or []:
        k = el.get("widgetType") or el.get("elType"); n[k] += 1
        for s, v in (el.get("settings") or {}).items():
            if v not in ("", None, [], {}): inv[k][s.replace("_tablet", "@t").replace("_mobile", "@m")] += 1
        walk(el.get("elements"))
with psycopg.connect(URL) as c:
    for (raw,) in c.execute("select meta_value from wordpress.postmeta where meta_key='_elementor_data' and post_id::bigint = any(%s)", (ids,)):
        try: walk(json.loads(raw))
        except Exception: pass
res = {k: {"count": n[k], "settings": dict(inv[k].most_common())} for k in sorted(n, key=lambda x: -n[x])}
(ROOT / "data/audit/settings_inventory.json").write_text(json.dumps(res, indent=1))
for k, v in res.items(): print(k, v["count"], len(v["settings"]), list(v["settings"])[:14])
