# Website Audit

Status: Phase 1 in progress. Raw data: `data/audit/` (git-ignored). Scripts: `scripts/audit/`.

## Platform (verified from SQL options + WXR, 2026-12-11)
- WordPress, siteurl/home `https://dougsilton.com`, permalinks `/%postname%/` (trailing slash), front page = page 1808 `home`.
- Theme: **Novo** with child theme `novo-child` (theme files NOT yet provided).
- Page builder: **Elementor** — page content lives in `_elementor_data` postmeta (JSON), not `post_content`.
- DB table prefix `wp_538a36d31c_` (104 tables).
- Active plugins (20): unlimited-elements-for-elementor, redux-framework, advanced-custom-fields,
  black-studio-tinymce-widget, content-sync-connector, elementor, insert-headers-and-footers,
  integrate-google-drive-premium, jet-elements, jet-popup, jetformbuilder, pixproof, pt-music-album,
  pt-novo-shortcodes, pt-portfolio, resmushit-image-optimizer, simple-custom-post-order, site-verify-gsc,
  wp-core-util, wp-file-manager.

## Content inventory (WXR)
| Type | Count |
|---|---|
| page | 38 published, 3 draft |
| pt-portfolio | 23 published, 1 draft |
| pt-music-album | 1 published, 1 draft |
| jet-popup | 10 (resume/awards PDF popups, initiatives, countries traveled, contract) |
| jet-form-builder | 1 (contact form) |
| nav_menu_item | 45 across 10 menus |
| attachment | 1,371 |
| header/footer builder (yprm) | 1 each; custom_css 2; elementor_library 1 |
| posts | 0 (no blog) |

Main menu ("Menu 1"): ABOUT · CALENDAR · DANCE · PHOTOGRAPHY · ADVENTURE · PRODUCTIONS · FLOW ARTS · CONTACT (/contact-and-booking/).
Section sub-menus: Dance (+ "Dance Menu 2"), Photography, Adventure, Productions, Flow Arts, Fun Videos.
Several sub-menu items are custom links (popups / external / anchors) — resolve targets during crawl.

## Live URL discovery
`data/manifests/urls.json`: **82 URLs, all HTTP 200** (robots.txt allows all; sitemap = WP core `wp-sitemap`).
- 38 pages (REST + sitemap), 23 `/pt-portfolio/*`, 7 `/pt-portfolio-category/*`, 1 `/pt-music-album/audio-tracks/`,
  10 `/jet-popup/*`, 1 author archive, header/footer builder URLs.
- **Likely theme-demo leftovers (need decision):** /agency/, /blog-horizontal/, /horizontal/, /services/,
  /recording-studio/, /contacts-2/, /shop/, /cart/, /checkout/, /my-account/ — not in main menu.
- **Internal/builder URLs exposed in sitemap (should not be public pages):** /jet-popup/*, /yprm_header_builder/*,
  /yprm_footer_builder/*, /author/admin_reri2peo/ (leaks admin username).

## Uploads (uploads.zip)
15,478 files, ~1.72 GB: 12,428 jpg, 2,117 webp, 510 png, 54 jpeg, 17 pdf, 16 svg, fonts (woff2/ttf/eot/woff),
plus css/js/xml/json/txt. Dirs: 2025 (9,683), al_opt_content (4,227 — optimiser output), 2017 (893), 2018 (482),
elementor (52), 2019/2021/2026 small. Note: `integrate-google-drive-premium` may serve some galleries from
Google Drive (media not in uploads) — verify during crawl.

## Security findings
| # | Finding | Evidence | Decision |
|---|---|---|---|
| S1 | Hidden casino/gambling spam links | `wp_options.widget_block` contains many blocks with `position:absolute; left:-9966px` links (vox-casinos, nvcasino, casino-portugal, zhwin.pl, biletico.pl …, ~100+) | Exclude all; do not migrate widget_block content without review |
| S2 | Spam form submissions | JetFormBuilder records with casino links (Russian) | Exclude; no form records migrated |
| S3 | `wp-file-manager` plugin active | active_plugins | High-risk plugin; likely compromise vector. Not migrated. Recommend owner audits WP install |
| S4 | Admin username exposed | `/author/admin_reri2peo/` in sitemap | No author archives on new site |
| S5 | Builder/popup internals indexable | jet-popup, yprm_* URLs in sitemap | Not public routes on new site; popups rebuilt as components |
| S6 | Unused WooCommerce pages | /shop/ /cart/ /checkout/ /my-account/ live | Pending decision (see PROGRESS blockers) |
| — | False positives | "Slot Theory", "Slot Control" in dance pages = West Coast Swing terminology | Legitimate content |
| — | PHP debug notices | Not yet observed — check during crawl | — |
