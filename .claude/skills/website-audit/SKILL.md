---
name: website-audit
description: Crawl and audit the live WordPress DougSilton.com site and its exports — URL discovery, content and SEO extraction, design tokens, functionality inventory, source security review, WordPress DB/WXR inspection. Use when gathering facts about the existing site.
---
# Website audit
1. Use/extend `scripts/crawl.*` (cached). Store HTML snapshots under `data/cache/html/`, never in context.
2. Discover URLs from sitemap, WXR, DB (`wp_posts`, `wp_options` permalinks) and crawl links → `data/manifests/urls.json`, `pages.json`.
3. Extract per page: title, meta/OG, headings, main content, image refs, nav, gallery config → `content.json`.
4. Extract design tokens (fonts, colours, spacing, breakpoints) from computed styles → `docs/DESIGN_SYSTEM.md`.
5. Inventory forms, sliders, lightboxes, scripts, embeds, plugins (incl. pt-addons) → `functionality.json`.
6. Security notes (exposed endpoints, outdated plugins, PII in DB) → `docs/WEBSITE_AUDIT.md`.
Re-crawl only when a page changed, data is missing, extraction failed, or for final sync.
Summaries only in chat; query manifests with `jq`/scripts.
