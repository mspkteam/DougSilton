# Progress

## Current phase
1 — Website audit (Phase 0 complete)

**Current task:** P5: Frontend — on Vercel preview (branch `feat/p5-frontend`); next: visual QA per page incl. mobile, then production deploy (approval).

## Completed
- P0-01 Verified: lean scaffold (CLAUDE.md, 8 skills, docs, manifests, .gitignore, git). Commit 213f5d0.
- P0-02 Verified: master prompt condensed into `docs/PROJECT_CONTEXT.md`.
- P1-01 Verified: source inventory (`scripts/audit/inspect_sources.py`) — WXR, SQL, uploads listing.
- P4-01 Verified: `studio/` (Sanity 7, clean TS template) + `web/` (Next.js 16.5, Tailwind 4) side by side;
  initial schema (page, siteSettings singleton, seo), singleton protection, desk structure, TypeGen, cached
  Sanity fetch helpers. Studio tsc + build pass; web lint + build pass; prod server smoke test OK.
- P5-01 Implemented: Drizzle + Neon (`web/src/db`), `enquiries` table mirroring the original Booking Form;
  migration `0000` applied to Neon (public.enquiries).
- P5-02 Verified: WordPress MySQL dump imported into Neon schema `wordpress` (104 tables, 21,686 rows, all counts
  match; content cross-checked with WXR) via `scripts/migration/import_wp_to_neon.py`. Migration scripts should query
  this schema instead of parsing the dump.
- P1-03 Verified: `scripts/audit/scrape_pages.py` — 59 real pages cached once (demo/builder URLs excluded), SEO +
  headings + images + links → `pages.json`; 140 CSS/font files → `data/cache/assets/`. No PHP notices or visible spam on live pages.
- P1-04 Verified: `scripts/audit/extract_layouts.py` — Elementor trees from Neon → `content.json`; widget inventory →
  `functionality.json` (28 widget types; 474 video links; portfolio galleries via `pt_gallery` meta, ordered).
- P2-01 Verified: `scripts/assets/match_assets.py` — 1,371 attachments: 994 exact, 2 equivalent original, 2 review,
  373 missing (all unused; mostly 2026/11 uploads absent from zip). 629 attachments used, 742 unused. 5,326 usages
  (527 portfolio-gallery positions). 0 unresolved live image URLs. Unknown-ID usages only on excluded demo pages.
- P1-02 Verified: live URL discovery (`scripts/audit/discover_urls.py`) — 82 URLs, all 200.

## Metrics (from inventories)
Pages discovered: 38 pages + 23 portfolio + 7 portfolio categories + 1 music album · Assets in uploads: 15,478
files · WP attachments: 1,371 · Pages migrated: 28 (+23 portfolio) · Real pages scraped: 59 · Attachments used: 629 (all mapped) · Assets migrated: 562 unique (630 paths)

## Blockers / decisions needed
- B1 Theme files (Novo + novo-child) not provided — needed for exact CSS/JS behaviour reference (live computed styles can substitute partly).
- B2 RESOLVED 2026-12-11: owner confirmed exclude demo pages (301 to relevant section): /agency/ /blog-horizontal/ /horizontal/ /services/ /recording-studio/ /contacts-2/ /shop/ /cart/ /checkout/ /my-account/ (proposal: exclude + 301 to relevant section after crawl confirms they are demo content).
- B3 Accounts: Sanity connected (u4oawmgi). GitHub `mspkteam/DougSilton` (public by owner decision 2026-12-11), main pushed. Vercel live at https://doug-silton-re.vercel.app/ (root dir `web`). Neon connected (PostgreSQL 18, empty); single database so far — dev/preview/prod branches not yet separated. Email provider deferred by owner (contact form stores to Neon; email later).
- B4 Owner should audit live WordPress (hidden casino links + wp-file-manager) — see WEBSITE_AUDIT S1–S3.

## Known issues
- K1 FIXED (P5-01): `src/proxy.ts` checks the path against the Sanity route list (shared `buildRoutes`) and rewrites
  unknown paths to a real 404. Verified locally: 76/76 pages 200; unknown paths, `/wp-login.php`, unknown portfolio 404.

## Next action
Phase 3 architecture: map the 28 Elementor/Novo widget types to Sanity section schemas + React components
(`data/manifests/functionality.json`), extract design tokens from `data/cache/assets/**.css` + `data/audit/design_tokens.json`.
Optional from owner: theme zip (novo + novo-child) for exact original CSS/JS.

| P3-01 | Design tokens extracted (`scripts/design/extract_tokens.py`), settings inventory (`scripts/audit/settings_inventory.py`); DESIGN_SYSTEM + ARCHITECTURE written | done |
| P3-02 | Sanity schemas: layoutBox tree + 18 blocks, page/portfolio/category/menu/popup/album/redirect, header/footer/settings singletons. tsc/typegen/build/lint pass | done |

| P4-02 | `scripts/migration/elementor_to_sanity.py` (dry-run default, `--write`): 98 docs (28 pages, 23 portfolios + 527 gallery photos, 25 categories, 10 popups, 8 menus, 1 album, header, footer, siteSettings); 630 assets extracted to `source/uploads` (mis-encoded zip names matched by skeleton+size); 0 unresolved assets, 0 dangling refs, all fields validated against `studio/schema.json`. Schema additions: pdfEmbed block, header builder fields, portfolio externalLink, album releaseDate/allowDownload, iconBoxItem rich text. tsc/build/typegen pass | done |

**Flags for owner:** links to /about-me/ (7, home banner) and /flow-arts/ (2) are 404 on live — kept as-is; album "Audio Tracks" uses the same MP3 for 3 tracks (source data); theme social links are `#` placeholders (not migrated).
**Not yet migrated (pending):** header side-panel content (sidebar widgets — widget_block contains spam, review needed); jet-popup display settings (width/trigger); booking-form field definitions (form 3880 → web component).

| P4-03 | Imported into Sanity `production` (owner approved 2026-12-11): 98 docs, 549 images + 13 files (= 562 unique contents of 630 paths, deduped by hash). `sanity documents validate`: 98 valid, 0 errors, 0 warnings, all references exist | done |

| P5-01 | Frontend: catch-all route `[[...path]]` from Sanity slugs (WP permalinks), Elementor-compatible DOM + per-element CSS generated from Sanity (`src/render/*`), original theme CSS bundled (`scripts/frontend/build_legacy_css.py` → `public/legacy/site.css`), header/mobile nav/side panel/preloader/footer/popups, banner slider, album player, lightbox, booking form → server action → Neon `enquiries` (honeypot, rate limit, dedupe; no email yet). lint + build pass; 76 routes 200 locally; home/about/dance visually match live at 1440px | verified locally |
| P5-02 | 32 of 1,626 page elements are not output by live (14 Jet mega-menus, 6 portfolio grids, 2 containers, 10 empty text blocks) → flagged hidden on all devices by the converter (`hide_not_rendered_on_live`), kept editable in CMS. NDJSON re-imported 2026-12-11 (98 valid, 0 errors/warnings) | done |

| P5-03 | Vercel preview from `feat/p5-frontend` builds (Sanity id/dataset default to public values; DB lazy). Checked via `vercel curl` (preview is behind Deployment Protection): pages 200, unknown + `/wp-login.php` 404, legacy CSS 200, hidden-element flags live. Vercel's Neon integration (`DOUGSILTON_STORAGE_*`, Sensitive) = same DB host as local (owner confirmed); `enquiries` exists (migration 1 applied). App uses `DATABASE_URL` or `DOUGSILTON_STORAGE_DATABASE_URL` | verified (form submission on Vercel not yet tested) |

**Next action:** owner test-submits the booking form on the preview; per-page visual QA vs live incl. mobile; booking-form email (provider = owner decision); injected portfolio-page Jet menu (WPCode snippet) not reproduced yet; Preview and Production share one DB (consider a Neon branch for Preview); production deploy + DNS need approval.
