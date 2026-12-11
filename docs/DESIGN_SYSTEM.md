# Design System (extracted, not designed)
Sources: `scripts/design/extract_tokens.py` → `data/audit/css_tokens.json`; theme options in `data/audit/design_tokens.json`.
The theme files themselves are not used (owner reports they're infected). Live compiled CSS is the reference.

## Typography
- Body: **Montserrat** 400, 16px (theme `body-font-face`). Headings H1–H6: Montserrat 700 — 60/48/36/30/24/18px.
- Elementor kit globals: primary Roboto 600 · secondary Roboto Slab 400 · text Roboto 400 · accent Roboto 500.
  Widgets that use `__globals__` resolve to these; many widgets override with Montserrat/Roboto explicitly.
- Self-host via `next/font/google` (Montserrat, Roboto, Roboto Slab), no external font CSS.

## Colour
- Site mode light; decor `#000000`; brand gold `#C48F56` (kit custom colour, 404 heading).
- Kit: primary `#6EC1E4`, secondary `#54595F`, text `#7A7A7A`, accent `#61CE70`. Most used: `#000`, `#fff`, `#f0f0f0`.

## Layout
- Container max width: theme `width` 1551 (header/footer builder widths 2448). Elementor flexbox containers.
- Breakpoints (Elementor): mobile ≤767, tablet ≤1024, desktop ≥1025.

## Chrome
- Preloader: "words" type, static "Doug" + dynamic "Silton".
- Header: yprm header builder post 1747 (`header_type_1747`, header space on). Footer: builder post 3385.
- 404 page: black bg, gold heading.
