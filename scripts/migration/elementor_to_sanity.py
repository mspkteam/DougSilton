"""Convert the WordPress/Elementor archive in Neon (schema `wordpress`) into Sanity documents.

Usage:
  python scripts/migration/elementor_to_sanity.py            # dry run: build + report, no files extracted
  python scripts/migration/elementor_to_sanity.py --write    # also extract used uploads to source/uploads and
                                                              # write data/cache/sanity/import.ndjson
Then (needs approval for production dataset):
  cd studio && npx sanity dataset import ../data/cache/sanity/import.ndjson production --replace

Outputs: data/cache/sanity/import.ndjson, data/cache/sanity/report.json (warnings, counts, unresolved links/assets).
Deterministic IDs (`wp-<type>-<id>`), so re-running is idempotent. Images/audio become `_sanityAsset` file
references; Sanity de-duplicates assets by content hash on import.
Mapping rules: only settings present in the source (data/audit/settings_inventory.json) are carried over;
Elementor defaults are applied only where Elementor itself would render them (documented inline).
"""
import hashlib, html, json, pathlib, re, sys, urllib.parse, zipfile
from collections import Counter, defaultdict
from html.parser import HTMLParser
import psycopg

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = [l.split("=", 1)[1].strip() for l in open(ROOT / "web/.env.local") if l.startswith("DATABASE_URL_UNPOOLED=")][0]
OUT = ROOT / "data/cache/sanity"
SITE = "https://dougsilton.com"
# Owner decision 2026-12-11 (DECISIONS.md): demo pages excluded, 301 to relevant section.
EXCLUDED = {2060, 2265, 2360, 2902, 2979, 4854, 9, 10, 11, 12}
BREAK = {"": "desktop", "_tablet": "tablet", "_mobile": "mobile"}
REPORT = {"warnings": [], "unresolved_links": Counter(), "unresolved_assets": Counter(), "counts": Counter(),
          "html_embeds": [], "guessed_links": {}, "dropped_refs": Counter()}


def warn(msg):
    REPORT["warnings"].append(msg)


# ---------------------------------------------------------------- PHP unserialize (WP options / meta)
def php_unserialize(s):
    b = s.encode("utf-8") if isinstance(s, str) else s
    pos = 0

    def read_until(ch):
        nonlocal pos
        end = b.index(ch.encode(), pos)
        v = b[pos:end].decode()
        pos = end + 1
        return v

    def parse():
        nonlocal pos
        t = chr(b[pos]); pos += 2
        if t == "N":
            return None
        if t in "ibd":
            v = read_until(";")
            return int(v) if t == "i" else (v == "1" if t == "b" else float(v))
        if t == "s":
            n = int(read_until(":")); pos += 1
            v = b[pos:pos + n].decode("utf-8", "replace"); pos += n + 2
            return v
        if t == "a":
            n = int(read_until(":")); pos += 1
            out = {}
            for _ in range(n):
                k = parse(); out[k] = parse()
            pos += 1
            return out
        raise ValueError(f"php type {t}")

    return parse()


# ---------------------------------------------------------------- context
class Ctx:
    def __init__(self, cur):
        self.cur = cur
        self.assets_by_id, self.assets_by_url = {}, {}
        for a in json.loads((ROOT / "data/manifests/assets.json").read_text(encoding="utf-8")):
            if a.get("localPath"):
                self.assets_by_id[a["wpId"]] = a
                self.assets_by_url[a["originalUrl"].split("://", 1)[1]] = a
        self.used_assets = {}
        self.paths = {}  # site path -> sanity id
        self.kit_colors, self.kit_typo = self.load_kit()

    def load_kit(self):
        self.cur.execute("select option_value from wordpress.options where option_name='elementor_active_kit'")
        kit = int(self.cur.fetchone()[0])
        self.cur.execute("select meta_value from wordpress.postmeta where post_id=%s and meta_key='_elementor_page_settings'", (kit,))
        ps = php_unserialize(self.cur.fetchone()[0])
        colors, typo = {}, {}
        for group in ("system_colors", "custom_colors"):
            for c in (ps.get(group) or {}).values():
                colors[c["_id"]] = c.get("color")
        for group in ("system_typography", "custom_typography"):
            for t in (ps.get(group) or {}).values():
                typo[t["_id"]] = {k.replace("typography_", ""): v for k, v in t.items() if k.startswith("typography_")}
        return colors, typo


CTX: Ctx


# ---------------------------------------------------------------- value helpers
def key(*parts):
    return hashlib.sha1("|".join(map(str, parts)).encode()).hexdigest()[:12]


def clean(d):
    """Drop None/empty values recursively."""
    if isinstance(d, dict):
        out = {k: clean(v) for k, v in d.items()}
        keep = ("marks", "markDefs")  # Portable Text expects these arrays even when empty
        return {k: v for k, v in out.items() if v not in (None, "", {}, []) or (k in keep and v == [])}
    if isinstance(d, list):
        return [x for x in (clean(v) for v in d) if x not in (None, "", {}, [])]
    return d


def dim(v):
    """Elementor dimensions -> 'T R B L' CSS string."""
    if not isinstance(v, dict) or all(str(v.get(s, "")) == "" for s in ("top", "right", "bottom", "left")):
        return None
    u = v.get("unit") or "px"
    return " ".join(f"{v.get(s) or 0}{u if str(v.get(s) or 0) != '0' else ''}" for s in ("top", "right", "bottom", "left"))


def slider(v):
    if isinstance(v, dict):
        if v.get("size") in ("", None):
            return None
        return f"{v['size']}{v.get('unit') or 'px'}"
    return str(v) if v not in (None, "") else None


def resp(s, k, conv=lambda x: x if x not in ("", None) else None):
    return clean({bp: conv(s.get(k + suf)) for suf, bp in BREAK.items()}) or None


def glob(s, k):
    """Value with __globals__ override resolved to the kit value."""
    g = (s.get("__globals__") or {}).get(k)
    if g:
        m = re.search(r"globals/colors\?id=(\w+)", g)
        if m:
            if m.group(1) in CTX.kit_colors:
                return CTX.kit_colors[m.group(1)]
            warn(f"unknown global colour {g}")
    return s.get(k) or None


def typo(s, prefix="typography"):
    g = (s.get("__globals__") or {}).get(f"{prefix}_typography")
    base = {}
    if g:
        m = re.search(r"globals/typography\?id=(\w+)", g)
        base = CTX.kit_typo.get(m.group(1), {}) if m else {}
    elif s.get(f"{prefix}_typography") != "custom":
        return None
    get = lambda k: s.get(f"{prefix}_{k}") or base.get(k)
    r = {
        "fontFamily": get("font_family"), "fontWeight": str(get("font_weight") or "") or None,
        "textTransform": get("text_transform"),
        "fontSize": clean({bp: slider(s.get(f"{prefix}_font_size{suf}") or (base.get("font_size") if not suf else None)) for suf, bp in BREAK.items()}),
        "lineHeight": clean({bp: slider(s.get(f"{prefix}_line_height{suf}") or (base.get("line_height") if not suf else None)) for suf, bp in BREAK.items()}),
        "letterSpacing": clean({bp: slider(s.get(f"{prefix}_letter_spacing{suf}")) for suf, bp in BREAK.items()}),
    }
    r = clean(r)
    return {"_type": "typography", **r} if r else None


def box(s, container=False):
    p = "" if container else "_"
    r = {
        "padding": resp(s, f"{p}padding", dim), "margin": resp(s, f"{p}margin", dim),
        # containers: --width; widgets: Elementor width mode (inherit/auto/initial) or custom width
        "width": resp(s, "width", slider) if container else (resp(s, "_element_custom_width", slider) or resp(s, "_element_width")),
        "alignSelf": resp(s, "_flex_align_self"),
        "hideOnDesktop": bool(s.get("hide_desktop")) or None, "hideOnTablet": bool(s.get("hide_tablet")) or None,
        "hideOnMobile": bool(s.get("hide_mobile")) or None,
        "anchorId": s.get("_element_id") or None, "cssClass": s.get("css_classes") or s.get("_css_classes") or None,
    }
    r = clean(r)
    return {"_type": "boxStyle", **r} if r else None


def asset_for(img):
    """Elementor/WP image ref ({id,url} or id or url) -> manifest asset, or None."""
    if not img:
        return None
    a = None
    if isinstance(img, dict):
        if str(img.get("id") or "").isdigit():
            a = CTX.assets_by_id.get(int(img["id"]))
        url = img.get("url") or ""
    elif isinstance(img, int) or str(img).isdigit():
        a, url = CTX.assets_by_id.get(int(img)), ""
    else:
        url = str(img)
    if not a and url:
        u = url.split("://", 1)[-1]
        a = CTX.assets_by_url.get(u) or CTX.assets_by_url.get(re.sub(r"-\d+x\d+(\.\w+)$", r"\1", u)) \
            or CTX.assets_by_url.get(re.sub(r"-scaled(\.\w+)$", r"\1", u))
    if not a:
        if url or img:
            REPORT["unresolved_assets"][str(url or img)] += 1
        return None
    CTX.used_assets[a["localPath"]] = a
    return a


def image(img, alt=None):
    a = asset_for(img)
    if not a:
        return None
    path = urllib.parse.quote((ROOT / "source" / a["localPath"]).as_posix(), safe="/:")  # file URI (percent-encoded)
    kind = "image" if a["mimeType"].startswith("image/") else "file"
    r = {"_type": "altImage" if kind == "image" else "file", "_sanityAsset": f"{kind}@file:///{path}"}
    if kind == "image":
        r["alt"] = alt or (img.get("alt") if isinstance(img, dict) else None) or a.get("altText") or None
        r["caption"] = a.get("caption") or None
    return clean(r)


def guess_404(p):
    """WordPress redirect_guess_404_permalink: unique published post whose slug starts with the last path segment
    (verified on live: /memory-lane/ -> /dance/memory-lane/). Ambiguous or no match -> None (live 404)."""
    seg = p.strip("/").split("/")[-1].split("?")[0]
    if not seg or "?" in p:
        return None
    hits = {v for k, v in CTX.paths.items() if k.strip("/").split("/")[-1].startswith(seg) and not k.startswith("/pt-portfolio-category/")}
    if len(hits) == 1:
        REPORT["guessed_links"][p] = next(iter(hits))
        return next(iter(hits))
    return None


def link(l, popup=None):
    """Elementor link dict / url string -> link object (internal -> reference)."""
    r = {}
    url = (l.get("url") if isinstance(l, dict) else l) or ""
    url = html.unescape(url.strip())
    if url:
        path = url[len(SITE):] if url.startswith(SITE) else (url if url.startswith("/") and not url.startswith("//") else None)
        if path is not None:
            p, _, frag = path.partition("#")
            p, _, query = p.partition("?")
            p = "/" + p.strip("/") + "/" if p.strip("/") else "/"
            target = CTX.paths.get(p) or guess_404(p)
            if target:
                r["page"] = {"_type": "reference", "_ref": target, "_weak": True}
                # with a page reference, `url` carries only the suffix (?query / #anchor)
                suffix = ("?" + query if query else "") + ("#" + frag if frag else "")
                if suffix:
                    r["url"] = suffix
            else:
                REPORT["unresolved_links"][path] += 1
                r["url"] = path
        else:
            r["url"] = url
        if isinstance(l, dict) and l.get("is_external") in ("on", True, "true"):
            r["newTab"] = True
    if popup and str(popup).isdigit():
        r["popup"] = {"_type": "reference", "_ref": f"wp-popup-{popup}", "_weak": True}
    return {"_type": "link", **r} if r else None


def icon(v):
    return (v or {}).get("value") if isinstance(v, dict) else (v or None)


# ---------------------------------------------------------------- HTML -> Portable Text
class PT(HTMLParser):
    BLOCKS = {"p": "normal", "h2": "h2", "h3": "h3", "h4": "h4", "h5": "h5", "h6": "h6", "blockquote": "blockquote", "div": "normal"}

    def __init__(self, seed):
        super().__init__(convert_charrefs=True)
        self.seed, self.blocks, self.cur, self.marks, self.stack = seed, [], None, [], []

    def block(self, style="normal"):
        self.cur = {"_type": "block", "_key": key(self.seed, len(self.blocks)), "style": style, "markDefs": [], "children": []}
        self.blocks.append(self.cur)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in self.BLOCKS:
            self.block(self.BLOCKS[tag]); self.stack.append((tag, None)); return
        if tag == "br":
            self.text("\n"); return
        if tag == "img":  # WP emoji images -> their alt character
            if "emoji" in (a.get("class") or ""):
                self.text(a.get("alt") or "")
            else:
                warn(f"img inside rich text dropped: {a.get('src')}")
            return
        mark = None
        if tag in ("strong", "b"):
            mark = "strong"
        elif tag in ("em", "i"):
            mark = "em"
        elif tag == "u":
            mark = "underline"
        elif tag == "a" and a.get("href"):
            if not self.cur:
                self.block()
            mark = key(self.seed, "m", len(self.blocks), len(self.cur["markDefs"]))
            lk = link({"url": a["href"], "is_external": "on" if a.get("target") == "_blank" else ""}) or {}
            self.cur["markDefs"].append({**lk, "_key": mark, "_type": "link"})
        elif tag == "span":
            m = re.search(r"color:\s*([^;]+)", a.get("style") or "")
            if m:
                if not self.cur:
                    self.block()
                mark = key(self.seed, "c", len(self.blocks), len(self.cur["markDefs"]))
                self.cur["markDefs"].append({"_type": "textColor", "_key": mark, "value": m.group(1).strip()})
            elif a.get("style"):
                warn(f"span style dropped: {a['style']}")
        self.stack.append((tag, mark))
        if mark:
            self.marks.append(mark)

    def handle_endtag(self, tag):
        while self.stack:
            t, mark = self.stack.pop()
            if mark:
                self.marks.remove(mark)
            if t == tag:
                break
        if tag in self.BLOCKS:
            self.cur = None

    def text(self, t):
        if not self.cur:
            if not t.strip():
                return
            self.block()
        ch = self.cur["children"]
        if ch and ch[-1]["marks"] == self.marks:
            ch[-1]["text"] += t
        else:
            ch.append({"_type": "span", "_key": key(self.seed, len(self.blocks), len(ch)), "text": t, "marks": list(self.marks)})

    def handle_data(self, d):
        self.text(re.sub(r"[ \t\r\n]+", " ", d))


def portable(src, seed):
    if not src or not str(src).strip():
        return None
    p = PT(seed)
    p.feed(str(src)); p.close()
    out = []
    for b in p.blocks:
        for c in b["children"]:
            c["text"] = re.sub(r" *\n *", "\n", c["text"])
        if b["children"]:
            b["children"][0]["text"] = b["children"][0]["text"].lstrip()
            b["children"][-1]["text"] = b["children"][-1]["text"].rstrip()
        if any(c["text"] for c in b["children"]):
            out.append(b)
    return out or None


# ---------------------------------------------------------------- widgets
def w_heading(s, n):
    # heading titles are HTML on live: decode entities (&amp; -> &); tags like <br> are rendered by the frontend
    return {"_type": "heading", "text": html.unescape(s.get("title") or "") or None, "level": s.get("header_size") or "h2", "link": link(s.get("link")),
            "variant": "standard", "color": glob(s, "title_color"), "hoverColor": glob(s, "title_hover_color"),
            "typography": typo(s), "align": resp(s, "align")}


def w_yprm_heading(s, n):
    return {"_type": "heading", "text": html.unescape(s.get("heading") or "") or None, "level": s.get("heading_size") or "h2", "variant": "novo",
            "decor": s.get("decor_type"), "color": glob(s, "title_color") or glob(s, "color"),
            "description": portable(s.get("editor"), n["id"]), "typography": typo(s),
            "descriptionTypography": typo(s, "desc_typography"), "align": resp(s, "align")}


def texturize(t):
    """Subset of WordPress wptexturize() as applied on live to text-editor content and post titles:
    ' - ' -> en dash, '---'/' -- ' -> em dash, '--' -> en dash, '...' -> ellipsis, apostrophes -> right single quote."""
    if not t:
        return t
    t = t.replace("---", "\u2014").replace(" -- ", " \u2014 ").replace("--", "\u2013").replace(" - ", " \u2013 ")
    t = t.replace("...", "\u2026")
    t = re.sub(r"(?<=\w)'(?=\w)", "\u2019", t)  # don't -> don’t, Bart's -> Bart’s
    return t


def texturize_pt(blocks):
    for b in blocks or []:
        for c in b.get("children", []):
            if c.get("text"):
                c["text"] = texturize(c["text"])
    return blocks


def w_text(s, n):
    ed = s.get("editor") or ""
    # live renders editor HTML as-is: no <p> in the source means bare text without paragraph margins
    return {"_type": "textBlock", "content": texturize_pt(portable(ed, n["id"])), "plain": True if ed.strip() and "<p" not in ed.lower() else None,
            "color": glob(s, "text_color"),
            "typography": typo(s), "align": resp(s, "align")}


def w_image(s, n):
    img = image(s.get("image"))
    if not img:
        warn(f"image widget {n['id']} without resolvable image"); return None
    if s.get("link_to") == "custom":
        lk = link(s.get("link"))
    else:
        lk = None
    return {"_type": "imageBlock", "image": img, "link": lk, "width": resp(s, "width", slider), "height": resp(s, "height", slider),
            "objectFit": resp(s, "object-fit"), "objectPosition": resp(s, "object-position"), "align": resp(s, "align")}


def w_video(s, n):
    vt = s.get("video_type") or "youtube"  # Elementor default
    url = s.get(f"{vt}_url")
    if not url:
        warn(f"video {n['id']} has no {vt}_url (Elementor would show its demo video) - skipped"); return None
    return {"_type": "video", "url": url, "aspectRatio": s.get("aspect_ratio") or "169"}


def w_button(s, n):
    ia = s.get("icon_align")
    return {"_type": "button", "label": s.get("text"), "link": link(s.get("link"), s.get("jet_attached_popup")),
            "icon": icon(s.get("selected_icon")), "iconPosition": {"row-reverse": "right", "right": "right", "row": "left", "left": "left"}.get(ia) if ia else None,
            "variant": "standard", "color": glob(s, "button_text_color"), "backgroundColor": glob(s, "background_color"),
            "hoverColor": glob(s, "hover_color"), "padding": resp(s, "text_padding", dim), "typography": typo(s), "align": resp(s, "align")}


def w_yprm_button(s, n):
    return {"_type": "button", "label": s.get("link_label"), "link": link(s.get("link_url"), s.get("jet_attached_popup")),
            "variant": "novo-style2" if s.get("style") == "style2" else "novo", "color": glob(s, "color"),
            "hoverColor": glob(s, "hover_color"), "align": resp(s, "align")}


def w_icon_list(s, n):
    items = [{"_type": "iconListItem", "_key": it.get("_id") or key(n["id"], i), "text": it.get("text"),
              "icon": icon(it.get("selected_icon")), "link": link(it.get("link"))} for i, it in enumerate(s.get("icon_list") or [])]
    div = {"show": s.get("divider") == "yes", "color": glob(s, "divider_color"), "weight": slider(s.get("divider_weight")),
           "height": slider(s.get("divider_height"))} if s.get("divider") == "yes" else None
    return {"_type": "iconList", "items": items, "inline": s.get("view") == "inline" or None, "spaceBetween": resp(s, "space_between", slider),
            "divider": div, "iconColor": glob(s, "icon_color"), "textColor": glob(s, "text_color"), "iconSize": slider(s.get("icon_size")),
            "textIndent": slider(s.get("text_indent")), "typography": typo(s, "icon_typography"), "align": resp(s, "icon_align")}


def w_divider(s, n):
    # `text` is only rendered by Elementor when look=line_text (never set on this site) -> not migrated.
    return {"_type": "divider", "width": resp(s, "width", slider), "weight": slider(s.get("weight")), "gap": slider(s.get("gap")),
            "color": glob(s, "color"), "align": resp(s, "align")}


def w_spacer(s, n):
    return {"_type": "spacer", "height": resp(s, "space", slider) or {"desktop": "50px"}}  # Elementor default 50px


def w_gallery(s, n):
    imgs = [x for x in (image(i) for i in s.get("wp_gallery") or []) if x]
    for i, im in enumerate(imgs):
        im["_key"] = key(n["id"], i)
    sp = slider(s.get("image_spacing_custom")) if s.get("image_spacing") == "custom" else None
    return {"_type": "gallery", "images": imgs, "columns": int(s.get("gallery_columns") or 4), "spacing": sp,
            "lightbox": s.get("gallery_link", "file") != "none"}


def refs(ids, prefix, k):
    return [{"_type": "reference", "_ref": f"{prefix}-{i}", "_key": key(k, i), "_weak": True} for i in ids if str(i).isdigit()]


def w_yprm_portfolio(s, n):
    cats = s.get("categories") or []
    cat_ids = [c for c in (CTX.cat_by_slug.get(x, x) for x in (cats if isinstance(cats, list) else [cats]))]
    items = s.get("items") or []
    cols = clean({"desktop": str(s.get("cols_xl") or s.get("cols_lg") or ""), "tablet": str(s.get("cols_md") or ""), "mobile": str(s.get("cols_sm") or s.get("cols_xs") or "")})
    return {"_type": "portfolioGrid", "projects": refs(items if isinstance(items, list) else [items], "wp-portfolio", n["id"]),
            "categories": refs(cat_ids, "wp-category", n["id"] + "c"), "limit": int(s["count_items"]) if str(s.get("count_items") or "").isdigit() else None,
            "layout": s.get("type"), "columns": cols or None, "showFilter": None if s.get("filter_buttons") is None else s.get("filter_buttons") != "off",
            "filterAlign": s.get("filter_buttons_align"), "openAsPopup": s.get("popup_gallery") == "on" or s.get("popup_gallery") == "yes" or None,
            "newTab": s.get("project_link_target") == "_blank" or None}


def w_portfolio(s, n):
    return {"_type": "portfolioGrid", "projects": refs(s.get("posts_posts_ids") or [], "wp-portfolio", n["id"]),
            "limit": s.get("posts_per_page"), "layout": "grid",
            "columns": clean({"desktop": str(s.get("columns") or ""), "tablet": str(s.get("columns_tablet") or ""), "mobile": str(s.get("columns_mobile") or s.get("columns_mobile_extra") or "")}),
            "gap": slider(s.get("column_gap")), "itemRatio": slider(s.get("item_ratio"))}


def w_audio(s, n):
    f = image(s.get("self_url"))
    return {"_type": "audioPlayer", "file": f if f and f["_type"] == "file" else None,
            "url": None if f else (s.get("self_url") or {}).get("url"), "loop": s.get("loop") == "yes" or None,
            "colors": clean({"button": glob(s, "play_pause_button_color"), "buttonBackground": glob(s, "play_pause_button_bg_color"),
                             "time": glob(s, "time_color"), "rail": glob(s, "total_progress_background_color"),
                             "progress": glob(s, "current_progress_background_color"), "volume": glob(s, "current_volume_background_color"),
                             "background": glob(s, "_background_color")}) or None,
            "buttonSize": slider(s.get("play_pause_button_font_size"))}


def w_icon_box(s, n):
    bw = s.get("border_width")
    return {"_type": "iconBox", "icon": icon(s.get("selected_icon")), "title": (s.get("title_text") or "").strip() or None,
            "text": s.get("description_text") or None, "link": link(s.get("link")), "view": s.get("view"),
            "primaryColor": glob(s, "primary_color"), "secondaryColor": glob(s, "secondary_color"), "hoverColor": glob(s, "hover_primary_color"),
            "titleColor": glob(s, "title_color"), "iconSize": slider(s.get("icon_size")),
            "borderWidth": f"{bw['top']}{bw.get('unit', 'px')}" if isinstance(bw, dict) and bw.get("top") else None,
            "titleTypography": typo(s, "title_typography")}


def w_yprm_icon_box(s, n):
    items = [{"_type": "iconBoxItem", "_key": it.get("_id") or key(n["id"], i), "icon": icon(it.get("icon")),
              "title": it.get("title") or None, "text": portable(it.get("text"), it.get("_id") or key(n["id"], i)), "link": link(it.get("link"))}
             for i, it in enumerate(s.get("items") or [])]
    return {"_type": "iconBoxGrid", "items": items, "columns": clean({"mobile": str(s.get("cols_xs") or "")}) or None,
            "iconSize": slider(s.get("icon_size")), "variant": s.get("style")}


def w_banner(s, n):
    slides = []
    for i, it in enumerate(s.get("banner_items_list") or []):
        slides.append({"_type": "bannerSlide", "_key": it.get("_id") or key(n["id"], i), "image": image(it.get("image")),
                       "heading": it.get("heading"), "subheading": it.get("sub_heading"), "text": it.get("text"),
                       "link": link(it.get("link")), "linkLabel": it.get("link_text") if it.get("link_button") == "on" else None,
                       "headingLevel": it.get("heading_size"), "verticalAlign": it.get("text_vertical_align"), "textAlign": it.get("text_align"),
                       "linkStyle": it.get("link_style"), "textColor": glob(it, "text_color_hex"), "subTextColor": glob(it, "sub_text_color_hex"),
                       "buttonColor": glob(it, "button_text_color"), "buttonHoverColor": glob(it, "button_text_color_hover")})
    about = {"label": s.get("about_label"), "image": image(s.get("about_image")), "subheading": s.get("about_sub_heading"),
             "heading": s.get("about_heading"), "text": s.get("about_text"), "linkLabel": s.get("about_read_more_link_title"),
             "link": link(s.get("about_read_more_link"))} if s.get("about_block") != "off" else None
    cats = [{"_type": "bannerCategory", "_key": c.get("_id") or key(n["id"], "c", i), "label": c.get("category_label"), "link": link(c.get("category_link"))}
            for i, c in enumerate(s.get("category_items_list") or [])]
    socials = [{"_type": "bannerSocial", "_key": c.get("_id") or key(n["id"], "s", i), "icon": icon(c.get("social_icon")),
                "url": (c.get("link") or {}).get("url")} for i, c in enumerate(s.get("social_items_list") or [])] if s.get("social_buttons") != "off" else []
    # WPCode snippet 5016 replaces the first `.banner-categories .item` with this public Google Calendar embed
    cal = "https://calendar.google.com/calendar/embed?src=kn1ve5j1vffvhv38pqlgkas5gs%40group.calendar.google.com&ctz=America%2FLos_Angeles"
    return {"_type": "banner", "slides": slides, "calendarEmbedUrl": cal if cats else None, "about": about, "categoriesLabel": s.get("categories_label"), "categories": cats,
            "socials": socials, "dotsPosition": s.get("dots_position"), "externalIndent": s.get("external_indent") == "on" or None,
            "aboutHeadingTypography": typo(s, "about_text_heading_typo")}


def w_form(s, n):
    return {"_type": "bookingForm", "buttonColor": glob(s, "booking_form_submit_bg_color"),
            "buttonHoverColor": glob(s, "booking_form_submit_bg_color_hover"), "align": resp(s, "booking_form_submit_alignment")}


def w_menu(s, n):
    return {"_type": "menu", "navigation": {"_type": "reference", "_ref": f"wp-navigation-{s.get('menu')}", "_weak": True},
            "typography": typo(s, "top_items_typography"), "align": resp(s, "main_menu_items_align")}


ALLOWED_IFRAME = re.compile(r"^https://(calendar\.google\.com|www\.google\.com/maps|maps\.google\.com|www\.youtube\.com|player\.vimeo\.com|ko-fi\.com|open\.spotify\.com|w\.soundcloud\.com)/")


def w_html(s, n):
    code = s.get("html") or ""
    srcs = re.findall(r"<iframe[^>]*\ssrc=\"([^\"]+)\"", code)
    REPORT["html_embeds"].append({"id": n["id"], "iframes": srcs, "has_script": "<script" in code.lower(), "len": len(code)})
    # Self-hosted PDF shown in an iframe (resumes, contracts) -> pdfEmbed with the uploaded file.
    if len(srcs) == 1 and re.search(r"/wp-content/uploads/.+\.pdf$", srcs[0], re.I) and "<script" not in code.lower():
        f = image(html.unescape(srcs[0]))
        if f:
            attr = lambda a: (re.search(rf'\s{a}="([^"]+)"', code) or [None, None])[1]
            return {"_type": "pdfEmbed", "file": f, "width": attr("width"), "height": attr("height")}
    if "<script" in code.lower() or not srcs or not all(ALLOWED_IFRAME.match(html.unescape(u)) for u in srcs):
        warn(f"html widget {n['id']} not migrated (non-allow-listed content) - see report.html_embeds"); return None
    return {"_type": "htmlEmbed", "code": code.strip()}


def w_album(s, n):
    return {"_type": "musicAlbum", "album": {"_type": "reference", "_ref": f"wp-album-{s.get('item')}"},
            "albumTypography": typo(s, "album_typo"), "listTypography": typo(s, "list_album_typo")}


def album_doc(cur, aid):
    cur.execute("""select p.post_title, max(case when m.meta_key='pt_music_album_tracks_meta' then m.meta_value end),
                   max(case when m.meta_key='pt_music_album_details_meta' then m.meta_value end),
                   max(case when m.meta_key='_thumbnail_id' then m.meta_value end)
                   from wordpress.posts p left join wordpress.postmeta m on m.post_id=p."ID" where p."ID"=%s and p.post_status='publish'
                   group by p."ID" """, (aid,))
    row = cur.fetchone()
    if not row:
        return None
    title, tracks, details, thumb = row
    det = php_unserialize(details) if details else {}
    out = []
    for i, t in enumerate((php_unserialize(tracks) if tracks else {}).values()):
        # WordPress has these two tracks on the Red Solo Cup file; owner approved the correct recordings (2026-12-14)
        fixed = {"680fb23e46a7f": "CONNECTION-LIVE-The-Blind-Deer-Project-7_20_10.mp3",
                 "680fb2cb570a3c": "DJ_S-GOT-US-FALLIN_-LIVE-The-Blind-Deer-Project-7_20_10.mp3"}.get(str(t.get("id")))
        if fixed:
            t["track_url"] = t["track_url"].rsplit("/", 1)[0] + "/" + fixed
        f = image(t.get("track_url"))
        out.append({"_type": "track", "_key": str(t.get("id") or key(aid, i)), "title": t.get("name"), "duration": t.get("duration"),
                    "file": f if f and f["_type"] == "file" else None, "url": None if f else t.get("track_url")})
    links = [{"_type": "albumLink", "_key": k, "label": k.replace("_", " ").title(), "url": det.get(k)}
             for k in ("spotify", "deezer", "apple_music", "google_play") if det.get(k)]
    return clean({"_id": f"wp-album-{aid}", "_type": "album", "title": html.unescape(title), "tracks": out, "links": links,
                  "allowDownload": det.get("download_link") == "yes", "releaseDate": det.get("date"),
                  "cover": image(int(thumb)) if thumb and thumb.isdigit() else None, "wpId": aid})


WIDGETS = {"yprm_music_album_item": w_album,"heading": w_heading, "yprm_heading": w_yprm_heading, "text-editor": w_text, "image": w_image, "video": w_video,
           "button": w_button, "yprm_button": w_yprm_button, "icon-list": w_icon_list, "divider": w_divider, "spacer": w_spacer,
           "image-gallery": w_gallery, "yprm_portfolio": w_yprm_portfolio, "portfolio": w_portfolio, "jet-audio": w_audio,
           "icon-box": w_icon_box, "yprm_icon_box": w_yprm_icon_box, "yprm_banner": w_banner, "jet-form-builder-form": w_form,
           "jet-mega-menu": w_menu, "html": w_html}


def shadow(s):
    if not s.get("box_shadow_box_shadow_type"):
        return None
    v = s.get("box_shadow_box_shadow") or {"horizontal": 0, "vertical": 0, "blur": 10, "spread": 0, "color": "rgba(0,0,0,0.5)"}
    return f"{v.get('horizontal', 0)}px {v.get('vertical', 0)}px {v.get('blur', 10)}px {v.get('spread', 0)}px {v.get('color', 'rgba(0,0,0,0.5)')}"


def border(s):
    if not s.get("border_border") or s.get("border_border") == "none":
        return None
    w = s.get("border_width") or {}
    sides = {w.get(x) for x in ("top", "right", "bottom", "left")}
    if len(sides) != 1:
        warn(f"non-uniform border {w} simplified to top width")
    return f"{w.get('top') or 0}{w.get('unit') or 'px'} {s['border_border']} {glob(s, 'border_color') or 'currentColor'}"


def flex_gap(v):
    """Elementor gaps {row, column, unit} -> 'row column' (as Elementor's --gap)."""
    if not isinstance(v, dict):
        return None
    u = v.get("unit") or "px"
    r, c = str(v.get("row", v.get("size", ""))), str(v.get("column", v.get("size", "")))
    if r == "" and c == "":
        return None
    return f"{r or 0}{u} {c or r or 0}{u}"


def container(n):
    s = n.get("settings") or {}
    bg = None
    if s.get("background_background") == "classic":
        pos = resp(s, "background_position")
        # x/y offsets only count when the position is "initial" (Custom); Elementor ignores leftovers otherwise
        if any(s.get("background_position" + suf) == "initial" for suf in BREAK):
            pos = clean({bp: f"{slider(s.get('background_xpos' + suf)) or '0px'} {slider(s.get('background_ypos' + suf)) or '0px'}"
                         if s.get("background_position" + suf) == "initial" else s.get("background_position" + suf)
                         for suf, bp in BREAK.items()})
        bg = clean({"color": glob(s, "background_color"), "image": image(s.get("background_image")) if (s.get("background_image") or {}).get("url") else None,
                    "position": pos or None, "size": resp(s, "background_size"), "repeat": s.get("background_repeat")})
    elif s.get("background_background"):
        warn(f"container {n['id']} background type {s['background_background']} not migrated")
    children = convert(n.get("elements"))
    return {"_type": "layoutBox", "_key": n["id"], "label": s.get("_title"), "children": children,
            "link": link(s.get("link")) if isinstance(s.get("link"), dict) else None,
            "direction": resp(s, "flex_direction"), "justify": resp(s, "flex_justify_content"), "alignItems": resp(s, "flex_align_items"),
            "gap": resp(s, "flex_gap", flex_gap),
            "wrap": resp(s, "flex_wrap"), "contentWidth": s.get("content_width") or "boxed", "boxedWidth": slider(s.get("boxed_width")),
            "minHeight": resp(s, "min_height", slider), "overflow": s.get("overflow"), "background": bg,
            "border": border(s), "shadow": shadow(s), "box": box(s, container=True)}


def convert(nodes):
    out = []
    for n in nodes or []:
        if n.get("elType") == "container":
            out.append(clean(container(n))); REPORT["counts"]["container"] += 1; continue
        wt = n.get("widgetType") or n.get("elType")
        fn = WIDGETS.get(wt)
        if not fn:
            warn(f"unsupported element {wt} ({n.get('id')})"); continue
        s = n.get("settings") or {}
        b = fn(s, n)
        if not b:
            continue
        b = clean({**b, "_key": n["id"], "box": box(s)})
        REPORT["counts"][b["_type"]] += 1
        out.append(b)
    return out


# ---------------------------------------------------------------- documents
def seo_for(url, pages):
    p = pages.get(url)
    return clean({"_type": "seo", "description": p.get("description") if p else None,
                  "noIndex": True if p and "noindex" in (p.get("robots") or "") else None}) or None


_POPUP_SETTINGS = None


def popup_settings():
    """JetPopup display settings as rendered live (data-settings on each popup), keyed by popup id."""
    global _POPUP_SETTINGS
    if _POPUP_SETTINGS is None:
        _POPUP_SETTINGS = {}
        for f in sorted((ROOT / "data/cache/html").glob("*.html")):
            h = f.read_text(encoding="utf-8", errors="replace")
            for m in re.finditer(r'id="jet-popup-(\d+)"[^>]*data-settings="([^"]+)"', h):
                _POPUP_SETTINGS.setdefault(m.group(1), json.loads(html.unescape(m.group(2))))
    return _POPUP_SETTINGS


def side_panel():
    """Side panel widgets (sidebar `sidebar`): taken from the live render, since the widget_block option also holds
    spam blocks (WEBSITE_AUDIT S1) - only the 5 widgets actually shown are migrated."""
    from bs4 import BeautifulSoup
    s = BeautifulSoup((ROOT / "data/cache/html/about.html").read_text(encoding="utf-8", errors="replace"), "lxml")
    sb = s.select_one(".side-bar-area")
    logo = sb.select_one("#block-8 img")
    heads = [h.get_text(strip=True) for h in sb.select(".widget h4")]
    menu_items = [a.get("href") for a in sb.select(".widget_nav_menu a")]
    socials = [{"_type": "social", "_key": key("side", i), "label": a.get_text(strip=True), "url": a.get("href"),
                "icon": next((c.replace("wp-social-link-", "") for c in a.find_parent("li").get("class", []) if c.startswith("wp-social-link-")), None)}
               for i, a in enumerate(sb.select("#block-9 a"))]
    nav16 = [f"{SITE}{p}" for p in ("/about/",)]  # sanity check: menu widget is Menu 1 (same items as header)
    if not menu_items or menu_items[0] != nav16[0]:
        warn("side panel menu differs from Menu 1")
    return {"sidebarLogo": image(logo.get("src")) if logo else None, "sidebarMenuTitle": heads[0] if heads else None,
            "sidebarSocialTitle": heads[1] if len(heads) > 1 else None, "sidebarSocials": socials}


def add_country_flags(docs):
    """Owner request 2026-12-14: flag next to every country in the Countries Traveled list (as studio/scripts/addCountryFlags.ts)."""
    flags = json.loads((pathlib.Path(__file__).parent / "country_flags.json").read_text(encoding="utf-8"))

    def line(t):
        m = re.match(r"(\d+\.\s+)(.*)$", t)
        if not m or re.search("[\U0001F1E6-\U0001F1FF]{2}|\U0001F3F4", t):
            return t
        k = next((k for k in flags if m[2].startswith(k)), None)
        return t if not k else f"{m[1]}{k} {''.join(chr(0x1F1E6 + ord(x) - 65) for x in flags[k])}{m[2][len(k):]}"

    def walk(n):
        if isinstance(n, dict):
            if n.get("_key") == "58813f0":
                for b in n.get("content") or []:
                    for c in b.get("children", []):
                        c["text"] = "\n".join(line(t) for t in (c.get("text") or "").split("\n"))
                return
            for v in n.values():
                walk(v)
        elif isinstance(n, list):
            for v in n:
                walk(v)

    walk([d for d in docs if d["_id"] == "wp-page-3549"])


def hide_not_rendered_on_live(docs):
    """Elements present in _elementor_data but not output by the live site (e.g. Jet mega-menu widgets, empty
    portfolio queries) are kept in the CMS but flagged hidden on all devices, so the render matches live and
    editors can re-enable them. Only pages with a cached live HTML snapshot are checked."""
    html = {f.stem: f.read_text(encoding="utf-8", errors="replace") for f in (ROOT / "data/cache/html").glob("*.html")}
    hidden = []
    for d in docs:
        # 3730 (Press & Promoters) is password protected: its snapshot only holds the password form
        if d["_type"] != "page" or d.get("wpId") == 3730:
            continue
        slug = (d.get("slug") or {}).get("current")
        key = "home" if d["_id"] == "wp-page-1808" else next((k for k in html if k == slug or k.endswith("__" + str(slug))), None)
        if not key:
            continue
        h = html[key]

        def walk(n):
            for c in n.get("sections") or n.get("children") or []:
                if f"elementor-element-{c['_key']}" not in h:
                    b = c.setdefault("box", {"_type": "boxStyle"})
                    b.update(hideOnDesktop=True, hideOnTablet=True, hideOnMobile=True)
                    hidden.append(f"{slug}:{c['_type']}:{c['_key']}")
                else:
                    walk(c)
        walk(d)
    REPORT["hidden_not_on_live"] = hidden
    REPORT["counts"]["hidden_not_on_live"] = len(hidden)


def main(write):
    global CTX
    con = psycopg.connect(URL)
    cur = con.cursor()
    CTX = Ctx(cur)
    pages_live = {p["url"]: p for p in json.loads((ROOT / "data/manifests/pages.json").read_text(encoding="utf-8"))}
    docs = []

    cur.execute("""select p."ID"::bigint, p.post_type, p.post_title, p.post_name, p.post_parent::bigint, p.menu_order,
                   max(case when m.meta_key='_elementor_data' then m.meta_value end),
                   max(case when m.meta_key='_thumbnail_id' then m.meta_value end),
                   max(case when m.meta_key='pt_gallery' then m.meta_value end),
                   max(case when m.meta_key='pt_portfolio_layout' then m.meta_value end),
                   max(case when m.meta_key='pt_portfolio_columns' then m.meta_value end),
                   max(case when m.meta_key='external_link' then m.meta_value end),
                   max(case when m.meta_key='_wp_page_template' then m.meta_value end),
                   max(case when m.meta_key='footer' then m.meta_value end)
            from wordpress.posts p left join wordpress.postmeta m on m.post_id=p."ID"
            where p.post_status='publish' and p.post_type in ('page','pt-portfolio','jet-popup','yprm_footer_builder')
            group by p."ID" order by p."ID" """)
    rows = [r for r in cur.fetchall() if r[0] not in EXCLUDED]
    by_id = {r[0]: r for r in rows}

    def page_path(pid):
        parts, r = [], by_id.get(pid)
        while r:
            parts.insert(0, r[3]); r = by_id.get(r[4]) if r[4] else None
        return "/" + "/".join(parts) + "/"

    # categories
    cur.execute("""select t.term_id::bigint, t.name, t.slug from wordpress.terms t join wordpress.term_taxonomy tt on tt.term_id=t.term_id
                   where tt.taxonomy='pt-portfolio-category' order by t.term_id""")
    cats = cur.fetchall()
    CTX.cat_by_slug = {slug: tid for tid, _, slug in cats}
    for tid, name, slug in cats:
        docs.append({"_id": f"wp-category-{tid}", "_type": "portfolioCategory", "title": html.unescape(name), "slug": {"_type": "slug", "current": slug}, "wpId": tid})
        CTX.paths[f"/pt-portfolio-category/{slug}/"] = f"wp-category-{tid}"
    cur.execute("""select tr.object_id::bigint, tr.term_taxonomy_id::bigint, tt.term_id::bigint from wordpress.term_relationships tr
                   join wordpress.term_taxonomy tt on tt.term_taxonomy_id=tr.term_taxonomy_id where tt.taxonomy='pt-portfolio-category'""")
    post_cats = defaultdict(list)
    for oid, _, tid in cur.fetchall():
        post_cats[oid].append(tid)

    # paths first (links resolve to references)
    front = None
    cur.execute("select option_value from wordpress.options where option_name='page_on_front'")
    front = int(cur.fetchone()[0])
    for r in rows:
        if r[1] == "page":
            CTX.paths[page_path(r[0])] = f"wp-page-{r[0]}"
        elif r[1] == "pt-portfolio":
            CTX.paths[f"/pt-portfolio/{r[3]}/"] = f"wp-portfolio-{r[0]}"
    CTX.paths["/"] = f"wp-page-{front}"

    for pid, ptype, title, slug, parent, order, edata, thumb, gal, layout, cols, ext, tpl, footer_opt in rows:
        tree = convert(json.loads(edata)) if edata else []
        if ptype == "page":
            url = SITE + ("/" if pid == front else page_path(pid))
            if not edata:
                warn(f"page {pid} {slug} has no Elementor data")
            docs.append(clean({"_id": f"wp-page-{pid}", "_type": "page", "title": texturize(html.unescape(title)), "slug": {"_type": "slug", "current": slug},
                               "parent": {"_type": "reference", "_ref": f"wp-page-{parent}"} if parent and parent in by_id else None,
                               "template": "landing" if tpl == "template-landing.php" else "default",
                               "hideFooter": True if footer_opt == "disabled" else None,  # Novo page option
                               "sections": tree, "seo": seo_for(url, pages_live), "wpId": pid}))
            if url not in pages_live:
                warn(f"page {slug} not found in live scrape ({url})")
        elif ptype == "pt-portfolio":
            ids = [int(m.group(1) or m.group(2)) for m in re.finditer(r'i:\d+;(?:i:(\d+);|s:\d+:"(\d+)";)', gal or "")]
            photos = []
            for i, aid in enumerate(ids):
                im = image(aid)
                if im:
                    im["_key"] = key(pid, i, aid); photos.append(im)
                else:
                    warn(f"portfolio {slug}: gallery attachment {aid} unresolved")
            docs.append(clean({"_id": f"wp-portfolio-{pid}", "_type": "portfolio", "title": texturize(html.unescape(title)), "slug": {"_type": "slug", "current": slug},
                               "coverImage": image(int(thumb)) if thumb and thumb.isdigit() else None,
                               "categories": refs(post_cats.get(pid, []), "wp-category", pid), "gallery": photos, "sections": tree,
                               "galleryStyle": layout, "columns": int(cols) if cols and cols.isdigit() else None,
                               "externalLink": link(ext) if ext else None,
                               "seo": seo_for(f"{SITE}/pt-portfolio/{slug}/", pages_live), "wpId": pid}))
            REPORT["counts"]["portfolio_photos"] += len(photos)
        elif ptype == "jet-popup":
            ps = popup_settings().get(str(pid), {})
            docs.append(clean({"_id": f"wp-popup-{pid}", "_type": "popup", "title": html.unescape(title), "sections": tree, "wpId": pid,
                               "triggerSelector": ps.get("custom-selector") if ps.get("open-trigger") == "custom-selector" else None,
                               "preventScrolling": ps.get("prevent-scrolling"), "closeOnOverlayClick": ps.get("close-on-overlay-click")}))
        elif ptype == "yprm_footer_builder":
            docs.append(clean({"_id": "footer", "_type": "footer", "sections": tree, "wpId": pid}))

    # music albums referenced by migrated pages
    for aid in sorted(set(re.findall(r'"_ref": "wp-album-(\d+)"', json.dumps(docs)))):
        a = album_doc(cur, int(aid))
        if a:
            docs.append(a)
        else:
            warn(f"album {aid} referenced but not published")

    # menus
    cur.execute("""select t.term_id::bigint, t.name, p."ID"::bigint, p.post_title, p.menu_order,
                   max(case when m.meta_key='_menu_item_type' then m.meta_value end),
                   max(case when m.meta_key='_menu_item_object_id' then m.meta_value end),
                   max(case when m.meta_key='_menu_item_url' then m.meta_value end),
                   max(case when m.meta_key='_menu_item_menu_item_parent' then m.meta_value end),
                   max(case when m.meta_key='_menu_item_target' then m.meta_value end),
                   max(o.post_title)
            from wordpress.terms t join wordpress.term_taxonomy tt on tt.term_id=t.term_id and tt.taxonomy='nav_menu'
            join wordpress.term_relationships tr on tr.term_taxonomy_id=tt.term_taxonomy_id
            join wordpress.posts p on p."ID"=tr.object_id and p.post_status='publish'
            join wordpress.postmeta m on m.post_id=p."ID"
            left join wordpress.postmeta mo on mo.post_id=p."ID" and mo.meta_key='_menu_item_object_id'
            left join wordpress.posts o on o."ID"::text=mo.meta_value
            group by 1,2,3,4,5 order by 1,5""")
    menus = defaultdict(list)
    names = {}
    for tid, mname, iid, ititle, order, itype, oid, iurl, parent, target, otitle in cur.fetchall():
        names[tid] = mname
        menus[tid].append(dict(id=iid, label=html.unescape(ititle or otitle or ""), type=itype, oid=oid, url=iurl, parent=int(parent or 0), target=target))
    for tid, items in menus.items():
        top, kids = [], defaultdict(list)
        for it in items:
            if it["type"] in ("post_type",):
                oid = int(it["oid"])
                if oid in EXCLUDED:
                    warn(f"menu {names[tid]}: item '{it['label']}' links to excluded demo page {oid}")
                lk = {"_type": "link", "page": {"_type": "reference", "_ref": f"wp-{'page' if oid in by_id and by_id[oid][1]=='page' else 'portfolio'}-{oid}", "_weak": True}} if oid in by_id else link(it["url"])
            elif it["type"] == "taxonomy":
                lk = {"_type": "link", "page": None, "url": None}
                lk = clean(lk) or link(it["url"]); warn(f"menu {names[tid]}: taxonomy item '{it['label']}' (term {it['oid']}) kept as url")
            else:
                lk = link(it["url"])
            if lk and it["target"] == "_blank":
                lk["newTab"] = True
            entry = {"_key": str(it["id"]), "label": it["label"], "link": lk}
            if it["parent"]:
                kids[it["parent"]].append({"_type": "navSubItem", **entry})
            else:
                top.append({"_type": "navItem", **entry})
        for t in top:
            t["children"] = kids.pop(int(t["_key"]), [])
        if kids:
            warn(f"menu {names[tid]}: {sum(map(len, kids.values()))} third-level items not migrated")
        docs.append(clean({"_id": f"wp-navigation-{tid}", "_type": "navigation", "title": html.unescape(names[tid]), "items": top, "wpId": tid}))

    # chrome: header builder + site settings (theme options)
    cur.execute("select option_name, option_value from wordpress.options where option_name in ('blogname','blogdescription','novo_theme')")
    opt = dict(cur.fetchall())
    theme = php_unserialize(opt["novo_theme"])
    hid = int(theme.get("header_style") or 0)
    cur.execute("select meta_value from wordpress.postmeta where post_id=%s and meta_key='header_builder'", (hid,))
    hb = json.loads(cur.fetchone()[0])
    els = {k: v.get("elements") or [] for k, v in hb.items()}
    logo = next((e["values"] for e in els.get("desktop_main_bar_left", []) if e["type"] == "logo"), {})
    menu_el = next((e["values"] for e in els.get("desktop_main_bar_right", []) if e["type"] == "menu"), {})
    docs.append(clean({"_id": "header", "_type": "header", "wpId": hid, "logoText": logo.get("text"),
                       "navigation": {"_type": "reference", "_ref": f"wp-navigation-{menu_el.get('navigation')}", "_weak": True} if menu_el else None,
                       "menuHoverStyle": menu_el.get("hover_type"), "submenuBorderColor": menu_el.get("submenu_border_color"),
                       "position": (hb.get("desktop", {}).get("values") or {}).get("position"),
                       "sidebarToggle": any(e["type"] == "sidebar" for e in els.get("desktop_main_bar_left", [])) or None,
                       "sidebarWord": theme.get("header_sidebar_word"), **side_panel()}))
    words = [theme.get(f"preloader_dinamic_word_{i}") for i in range(1, 6)]
    docs.append(clean({"_id": "siteSettings", "_type": "siteSettings", "siteName": opt["blogname"], "tagline": opt["blogdescription"],
                       "homepage": {"_type": "reference", "_ref": f"wp-page-{front}"},
                       # WPCode snippet 8543 injects nav menu 47 after the title on single portfolio pages
                       "portfolioMenu": {"_type": "reference", "_ref": "wp-navigation-47", "_weak": True},
                       "preloader": {"show": theme.get("preloader_show") == "true", "staticWord": theme.get("preloader_static_word"),
                                     "words": list(dict.fromkeys(w for w in words if w))}}))
    if any(theme.get(f"social_link{i}") == "#" for i in range(1, 8)):
        warn("theme social links are '#' placeholders - not migrated (real links live in footer/banner)")

    # integrity: references to posts that no longer exist (deleted projects/terms) are dropped, as WP/Elementor
    # silently skip them when rendering.
    ids = {d["_id"] for d in docs}

    def prune(v):
        if isinstance(v, list):
            keep = []
            for x in v:
                if isinstance(x, dict) and x.get("_type") == "reference" and x["_ref"] not in ids:
                    REPORT["dropped_refs"][x["_ref"]] += 1
                    continue
                keep.append(prune(x))
            return keep
        if isinstance(v, dict):
            return {k: prune(x) for k, x in v.items()}
        return v

    docs = [clean(prune(d)) for d in docs]
    hide_not_rendered_on_live(docs)
    add_country_flags(docs)
    dangling =Counter(m for m in re.findall(r'"_ref": "([^"]+)"', json.dumps(docs)) if m not in ids)
    REPORT["dangling_refs"] = dict(dangling)
    REPORT["counts"]["documents"] = len(docs)
    REPORT["counts"].update(Counter("doc:" + d["_type"] for d in docs))
    REPORT["counts"]["assets_used"] = len(CTX.used_assets)

    OUT.mkdir(parents=True, exist_ok=True)
    if write:
        z = zipfile.ZipFile(ROOT / "uploads.zip")
        names_in_zip = set(z.namelist())
        # some entries have mis-encoded (non-UTF-8) names: match on ASCII skeleton + exact byte size
        skel = lambda s: re.sub(r"[^\x00-\x7f]+", "_", s)
        by_skel = defaultdict(list)
        for i in z.infolist():
            by_skel[skel(i.filename)].append(i)
        extracted = 0
        for lp, a in CTX.used_assets.items():
            dest = ROOT / "source" / lp
            if dest.exists() and dest.stat().st_size == a["fileSize"]:
                continue
            member = lp if lp in names_in_zip else next((i.filename for i in by_skel.get(skel(lp), []) if i.file_size == a["fileSize"]), None)
            if not member:
                warn(f"asset {lp} missing from uploads.zip"); continue
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(z.read(member)); extracted += 1
        REPORT["counts"]["assets_extracted"] = extracted
        with open(OUT / "import.ndjson", "w", encoding="utf-8") as f:
            for d in docs:
                f.write(json.dumps(d, ensure_ascii=False) + "\n")
    rep = {**REPORT, "unresolved_links": REPORT["unresolved_links"].most_common(), "unresolved_assets": REPORT["unresolved_assets"].most_common(),
           "counts": dict(REPORT["counts"]), "warning_count": len(REPORT["warnings"])}
    (OUT / "report.json").write_text(json.dumps(rep, indent=1, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({"mode": "write" if write else "dry-run", "counts": rep["counts"], "warnings": len(rep["warnings"]),
                      "unresolved_links": len(rep["unresolved_links"]), "unresolved_assets": len(rep["unresolved_assets"]),
                      "dangling_refs": len(dangling)}, indent=1))


if __name__ == "__main__":
    main("--write" in sys.argv)
