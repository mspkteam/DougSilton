"""Extract design tokens (fonts, colours, kit globals) from downloaded live CSS -> data/audit/css_tokens.json."""
import json, re, collections, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
A = ROOT / "data/cache/assets"
out = {"fontFaces": [], "kitVars": {}, "fontFamilies": {}, "colors": {}, "fontSizes": {}, "breakpoints": {}}
ff, col, fs, bp = collections.Counter(), collections.Counter(), collections.Counter(), collections.Counter()
for p in A.rglob("*"):
    if not p.is_file() or p.suffix.lower() not in (".css", "") : continue
    try: t = p.read_text("utf-8", "ignore")
    except Exception: continue
    if "{" not in t: continue
    rel = str(p.relative_to(A)).replace("\\", "/")
    for m in re.finditer(r"@font-face\s*{([^}]*)}", t):
        b = m.group(1)
        fam = re.search(r"font-family:\s*['\"]?([^;'\"]+)", b); w = re.search(r"font-weight:\s*([^;]+)", b); s = re.search(r"font-style:\s*([^;]+)", b)
        src = re.findall(r"url\(['\"]?([^)'\"]+)", b)
        out["fontFaces"].append({"family": fam and fam.group(1).strip(), "weight": w and w.group(1).strip(), "style": s and s.group(1).strip(), "src": src[:2], "file": rel})
    for m in re.finditer(r"--e-global-([a-z]+)-([a-z0-9]+)-?([a-z-]*):\s*([^;}]+)", t):
        out["kitVars"][f"{m.group(1)}-{m.group(2)}{'-'+m.group(3) if m.group(3) else ''}"] = m.group(4).strip()
    for m in re.finditer(r"font-family:\s*([^;}]+)", t): ff[m.group(1).strip()] += 1
    for m in re.finditer(r"(?<![\w-])(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))", t): col[m.group(1).lower()] += 1
    for m in re.finditer(r"font-size:\s*([^;}]+)", t): fs[m.group(1).strip()] += 1
    for m in re.finditer(r"@media[^{]*?(max|min)-width:\s*(\d+)px", t): bp[f"{m.group(1)}-{m.group(2)}"] += 1
out["fontFamilies"] = dict(ff.most_common(25)); out["colors"] = dict(col.most_common(40))
out["fontSizes"] = dict(fs.most_common(30)); out["breakpoints"] = dict(bp.most_common(15))
seen=set(); out["fontFaces"] = [f for f in out["fontFaces"] if not (k:=(f["family"],f["weight"],f["style"])) in seen and not seen.add(k)]
(ROOT/"data/audit/css_tokens.json").write_text(json.dumps(out, indent=1))
print("faces", [(f["family"], f["weight"], f["style"]) for f in out["fontFaces"] if f["family"] and "awesome" not in f["family"].lower() and "eicons" not in f["family"].lower() and "dashicons" not in f["family"].lower()])
print("kit", out["kitVars"]); print("fam", list(out["fontFamilies"].items())[:12]); print("col", list(out["colors"].items())[:25]); print("bp", out["breakpoints"])
