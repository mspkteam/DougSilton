"""Extract page layouts from Elementor data stored in Neon (schema `wordpress`).

Usage: python scripts/audit/extract_layouts.py
Outputs: data/manifests/content.json   (per page/portfolio: widget tree, images, galleries, videos, links, texts)
         data/manifests/functionality.json (site-wide widget inventory with pages using each)
         data/audit/design_tokens.json  (Elementor kit global colours/typography/settings)
"""
import json, pathlib, re
from collections import Counter, defaultdict
import psycopg

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = [l.split("=", 1)[1].strip() for l in open(ROOT / "web/.env.local") if l.startswith("DATABASE_URL_UNPOOLED=")][0]
VIDEO = re.compile(r"https?://(?:www\.)?(?:youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com)/[^\s\"'<>]+")
TAG = re.compile(r"<[^>]+>")


def walk(nodes, out, depth=0):
    tree = []
    for n in nodes or []:
        s = n.get("settings") or {}
        kind = n.get("widgetType") or n.get("elType")
        item = {"type": kind}
        if n.get("elType") in ("container", "section", "column"):
            for k in ("content_width", "flex_direction", "_column_size", "layout", "min_height", "background_background",
                      "background_image", "background_video_link", "padding", "margin", "boxed_width", "css_classes", "_element_id"):
                if s.get(k) not in (None, "", {}, []):
                    item[k] = s[k]
        else:
            item["settings"] = {k: v for k, v in s.items() if not k.startswith("_") or k in ("_css_classes", "_element_id")}
            out["widgets"][kind] += 1
        # images: any {"id":..,"url":..} objects and gallery arrays
        blob = json.dumps(s)
        for m in re.finditer(r'\{"(?:url|id)":[^{}]*?\}', blob):
            try:
                o = json.loads(m.group(0))
            except ValueError:
                continue
            if o.get("url") and re.search(r"\.(jpe?g|png|webp|gif|svg|pdf|mp4)$", o["url"], re.I):
                out["images"].append({"id": o.get("id"), "url": o["url"], "widget": kind})
        for k, v in s.items():
            if isinstance(v, list) and v and all(isinstance(x, dict) and "id" in x for x in v) and ("gallery" in k or "images" in k or "slides" in k):
                out["galleries"].append({"widget": kind, "field": k, "ids": [x.get("id") for x in v], "urls": [x.get("url") for x in v]})
        out["videos"].update(VIDEO.findall(blob.replace("\\/", "/")))
        for k in ("editor", "title", "description_text", "text", "content", "html"):
            if isinstance(s.get(k), str) and s[k].strip():
                out["texts"].append({"widget": kind, "field": k, "text": TAG.sub(" ", s[k]).strip()[:4000]})
        if isinstance(s.get("link"), dict) and s["link"].get("url"):
            out["links"].append(s["link"]["url"])
        if n.get("elements"):
            item["children"] = walk(n["elements"], out, depth + 1)
        tree.append(item)
    return tree


def main():
    con = psycopg.connect(URL)
    c = con.cursor()
    c.execute("""
        select p."ID"::bigint, p.post_type, p.post_status, p.post_title, p.post_name, p.post_parent::bigint, p.menu_order,
               max(case when m.meta_key='_elementor_data' then m.meta_value end),
               max(case when m.meta_key='_wp_page_template' then m.meta_value end),
               max(case when m.meta_key='_thumbnail_id' then m.meta_value end),
               p.post_content
        from wordpress.posts p left join wordpress.postmeta m on m.post_id = p."ID"
        where p.post_type in ('page','pt-portfolio','jet-popup','yprm_header_builder','yprm_footer_builder','pt-music-album')
          and p.post_status in ('publish','draft')
        group by p."ID" order by p.post_type, p."ID" """)
    content, usage = [], defaultdict(set)
    total_widgets = Counter()
    for pid, ptype, status, title, slug, parent, order, edata, tpl, thumb, body in c.fetchall():
        out = {"widgets": Counter(), "images": [], "galleries": [], "videos": set(), "texts": [], "links": []}
        tree = walk(json.loads(edata), out) if edata else []
        for w in out["widgets"]:
            usage[w].add(f"{ptype}:{slug or pid}")
        total_widgets.update(out["widgets"])
        content.append({
            "wp_id": pid, "type": ptype, "status": status, "title": title, "slug": slug, "parent": int(parent or 0),
            "menu_order": order, "template": tpl, "thumbnail_id": thumb, "builder": "elementor" if edata else "classic",
            "post_content_len": len(body or ""), "widgets": dict(out["widgets"]), "images": out["images"],
            "galleries": out["galleries"], "videos": sorted(out["videos"]), "links": sorted(set(out["links"])),
            "texts": out["texts"], "tree": tree,
        })
    (ROOT / "data/manifests/content.json").write_text(json.dumps(content, indent=1), encoding="utf-8")
    func = [{"widget": w, "count": total_widgets[w], "used_on": sorted(usage[w])} for w, _ in total_widgets.most_common()]
    (ROOT / "data/manifests/functionality.json").write_text(json.dumps(func, indent=1), encoding="utf-8")

    c.execute("select option_value from wordpress.options where option_name='elementor_active_kit'")
    kit = c.fetchone()
    tokens = {}
    if kit:
        c.execute("select meta_value from wordpress.postmeta where post_id=%s and meta_key='_elementor_page_settings'", (int(kit[0]),))
        r = c.fetchone()
        if r and r[0]:
            tokens["elementor_kit_raw_php_serialized"] = r[0][:200000]
    c.execute("select option_name, left(option_value, 200000) from wordpress.options where option_name in ('novo_theme','theme_mods_novo-child','theme_mods_novo','elementor_container_width','elementor_viewport_lg','elementor_viewport_md')")
    tokens["options"] = dict(c.fetchall())
    (ROOT / "data/audit/design_tokens.json").write_text(json.dumps(tokens, indent=1), encoding="utf-8")

    print("items:", Counter((x["type"], x["status"]) for x in content))
    print("widget inventory:", [(f["widget"], f["count"], len(f["used_on"])) for f in func])
    print("galleries:", sum(len(x["galleries"]) for x in content), "| gallery images:", sum(len(g["ids"]) for x in content for g in x["galleries"]))
    print("videos:", len({v for x in content for v in x["videos"]}))
    print("design token sources:", list(tokens.get("options", {}).keys()), "| kit settings:", "elementor_kit_raw_php_serialized" in tokens)


if __name__ == "__main__":
    main()
