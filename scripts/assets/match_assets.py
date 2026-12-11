"""Match WordPress attachments + every image usage to files in uploads.zip.

Usage: python scripts/assets/match_assets.py
Inputs : Neon `wordpress` schema, data/audit/uploads_listing.json, data/manifests/content.json, data/manifests/pages.json
Outputs: data/manifests/assets.json        (one record per attachment: file, dims, alt, caption, best original, confidence)
         data/manifests/asset-usages.json  (every usage: page/portfolio, context, gallery position)
         data/audit/asset_unresolved.json  (page image URLs that matched no attachment/file)
"""
import json, pathlib, re, urllib.parse
from collections import Counter, defaultdict
import psycopg

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = [l.split("=", 1)[1].strip() for l in open(ROOT / "web/.env.local") if l.startswith("DATABASE_URL_UNPOOLED=")][0]
UPLOADS = "https://dougsilton.com/wp-content/uploads/"
SIZE = re.compile(r"-(\d+)x(\d+)(?=\.[a-z0-9]+$)", re.I)
EXT = re.compile(r"\.(jpe?g|png|webp|gif|svg|avif|pdf|mp4|webm)$", re.I)


def norm_key(path: str) -> str:
    """uploads-relative path -> variant-independent key (strip size suffix, -scaled, extension)."""
    p = urllib.parse.unquote(path.split("?")[0]).lower()
    p = re.sub(r"^.*?/wp-content/uploads/", "", p)
    p = re.sub(r"^al_opt_content/image/[^/]*?/?", "", p)  # optimiser copies
    p = SIZE.sub("", p)
    p = re.sub(r"-scaled(?=\.)", "", p)
    p = re.sub(r"\.(jpe?g|png|webp|gif|avif)(\.webp)?$", "", p)
    return p


def main():
    files = json.loads((ROOT / "data/audit/uploads_listing.json").read_text())
    by_path = {f["path"][len("uploads/"):]: f for f in files if f["path"].startswith("uploads/")}
    by_key = defaultdict(list)
    for rel in by_path:
        if EXT.search(rel):
            by_key[norm_key(rel)].append(rel)

    c = psycopg.connect(URL).cursor()
    c.execute("""
      select p."ID"::bigint, p.post_title, p.post_excerpt, p.post_mime_type, p.post_parent::bigint, p.guid,
        max(case when m.meta_key='_wp_attached_file' then m.meta_value end),
        max(case when m.meta_key='_wp_attachment_metadata' then m.meta_value end),
        max(case when m.meta_key='_wp_attachment_image_alt' then m.meta_value end)
      from wordpress.posts p left join wordpress.postmeta m on m.post_id=p."ID"
      where p.post_type='attachment' group by p."ID" """)
    assets, by_id, url_to_id = [], {}, {}
    for aid, title, caption, mime, parent, guid, attached, meta, alt in c.fetchall():
        meta = meta or ""
        wh = re.search(r's:5:"width";i:(\d+);s:6:"height";i:(\d+);', meta)
        orig = re.search(r's:14:"original_image";s:\d+:"([^"]+)"', meta)
        attached = attached or ""
        folder = attached.rsplit("/", 1)[0] + "/" if "/" in attached else ""
        candidates = []
        if orig and folder + orig.group(1) in by_path:
            candidates.append((folder + orig.group(1), "verified_equivalent_original"))  # pre-"-scaled" original
        if attached in by_path:
            candidates.append((attached, "verified_exact"))
        if not candidates:
            for rel in by_key.get(norm_key(attached), []):
                if not SIZE.search(rel):
                    candidates.append((rel, "probable_review"))
        best, conf = (candidates[0] if candidates else (None, "missing"))
        rec = {
            "assetId": f"wp-attachment-{aid}", "wpId": aid, "originalUrl": UPLOADS + attached if attached else guid,
            "localPath": ("uploads/" + best) if best else None, "filename": best.rsplit("/", 1)[-1] if best else None,
            "mimeType": mime, "fileSize": by_path[best]["size"] if best else None, "crc32": by_path[best]["crc"] if best else None,
            "width": int(wh.group(1)) if wh else None, "height": int(wh.group(2)) if wh else None,
            "altText": alt or "", "caption": caption or "", "title": title, "parentId": parent,
            "matchConfidence": conf, "usageCount": 0, "sanityAssetId": None, "migrationStatus": "not started",
        }
        rec["aspectRatio"] = round(rec["width"] / rec["height"], 4) if rec["width"] and rec["height"] else None
        assets.append(rec)
        by_id[aid] = rec
        if attached:
            url_to_id[norm_key(attached)] = aid

    usages = []

    def use(aid, owner, context, position=None, url=None):
        rec = by_id.get(aid)
        if rec:
            rec["usageCount"] += 1
        usages.append({"assetId": f"wp-attachment-{aid}" if rec else None, "wpId": aid, "owner": owner, "usageType": context,
                       "galleryPosition": position, "sourceUrl": url, "resolved": bool(rec)})

    c.execute("""select p.post_name, p.post_type, m.meta_key, m.meta_value from wordpress.postmeta m join wordpress.posts p on p."ID"=m.post_id
                 where m.meta_key in ('pt_gallery','_thumbnail_id') and p.post_status in ('publish','draft') and p.post_type <> 'attachment'""")
    for slug, ptype, key, val in c.fetchall():
        owner = f"{ptype}:{slug}"
        if key == "_thumbnail_id" and val and val.isdigit():
            use(int(val), owner, "featured_image")
        elif key == "pt_gallery":
            for pos, aid in enumerate(re.findall(r"i:\d+;i:(\d+);", val or "")):
                use(int(aid), owner, "portfolio_gallery", pos)

    content = json.loads((ROOT / "data/manifests/content.json").read_text())
    for item in content:
        owner = f"{item['type']}:{item['slug'] or item['wp_id']}"
        for img in item["images"]:
            aid = img.get("id") if isinstance(img.get("id"), int) else url_to_id.get(norm_key(img["url"]))
            use(aid, owner, "elementor:" + img["widget"], None, img["url"])
        for g in item["galleries"]:
            for pos, aid in enumerate(g["ids"]):
                use(aid, owner, "elementor_gallery:" + g["widget"], pos)

    unresolved = Counter()
    pages = json.loads((ROOT / "data/manifests/pages.json").read_text())
    for p in pages:
        for u in p["images"]:
            if "/wp-content/uploads/" not in u:
                continue
            k = norm_key(u)
            aid = url_to_id.get(k)
            if aid:
                use(aid, "live:" + p["slug"], "rendered_html", None, u)
            elif by_key.get(k):
                usages.append({"assetId": None, "wpId": None, "owner": "live:" + p["slug"], "usageType": "rendered_html_file_only",
                               "galleryPosition": None, "sourceUrl": u, "localPath": "uploads/" + sorted(by_key[k], key=len)[0], "resolved": True})
            else:
                unresolved[u] += 1

    (ROOT / "data/manifests/assets.json").write_text(json.dumps(assets, indent=1), encoding="utf-8")
    (ROOT / "data/manifests/asset-usages.json").write_text(json.dumps(usages, indent=1), encoding="utf-8")
    (ROOT / "data/audit/asset_unresolved.json").write_text(json.dumps(unresolved.most_common(), indent=1), encoding="utf-8")

    print("attachments:", len(assets), "| confidence:", dict(Counter(a["matchConfidence"] for a in assets)))
    print("attachments used:", sum(1 for a in assets if a["usageCount"]), "| unused:", sum(1 for a in assets if not a["usageCount"]))
    print("usages:", len(usages), "| by type:", dict(Counter(u["usageType"].split(":")[0] for u in usages)))
    print("usages with unknown attachment id:", sum(1 for u in usages if not u["resolved"]))
    print("unresolved live image URLs:", len(unresolved), unresolved.most_common(5))
    print("portfolio gallery images:", sum(1 for u in usages if u["usageType"] == "portfolio_gallery"))


if __name__ == "__main__":
    main()
