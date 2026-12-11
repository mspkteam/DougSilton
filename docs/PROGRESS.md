# Progress

## Current phase
1 — Website audit (Phase 0 complete)

## Current task
P1-03: Playwright crawl of all 82 URLs → HTML snapshots, per-page content/SEO/heading extraction, screenshots.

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
- P1-02 Verified: live URL discovery (`scripts/audit/discover_urls.py`) — 82 URLs, all 200.

## Metrics (from inventories)
Pages discovered: 38 pages + 23 portfolio + 7 portfolio categories + 1 music album · Assets in uploads: 15,478
files · WP attachments: 1,371 · Pages migrated: 0 · Assets mapped: 0

## Blockers / decisions needed
- B1 Theme files (Novo + novo-child) not provided — needed for exact CSS/JS behaviour reference (live computed styles can substitute partly).
- B2 RESOLVED 2026-12-11: owner confirmed exclude demo pages (301 to relevant section): /agency/ /blog-horizontal/ /horizontal/ /services/ /recording-studio/ /contacts-2/ /shop/ /cart/ /checkout/ /my-account/ (proposal: exclude + 301 to relevant section after crawl confirms they are demo content).
- B3 Accounts: Sanity connected (u4oawmgi). GitHub `mspkteam/DougSilton` (public by owner decision 2026-12-11), main pushed. Vercel live at https://doug-silton-re.vercel.app/ (root dir `web`). Neon connected (PostgreSQL 18, empty); single database so far — dev/preview/prod branches not yet separated. Email provider deferred by owner (contact form stores to Neon; email later).
- B4 Owner should audit live WordPress (hidden casino links + wp-file-manager) — see WEBSITE_AUDIT S1–S3.

## Known issues
- K1 `/[slug]/` returns HTTP 200 (not 404) for unknown slugs: `notFound()` runs inside a Suspense boundary after
  the PPR shell is streamed. Fix when building real routing (generateStaticParams over Sanity slugs / resolve
  route before streaming). Must be fixed before launch (SEO: correct status codes).

## Next action
Install Playwright locally (scripts workspace) and build the cached crawler (`scripts/audit/crawl.ts`): HTML snapshot, extracted content/SEO JSON, menu link resolution, screenshots at 7 viewports for priority templates first.
