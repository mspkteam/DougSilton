# Progress

## Current phase
1 — Website audit (Phase 0 complete)

## Current task
P1-03: Playwright crawl of all 82 URLs → HTML snapshots, per-page content/SEO/heading extraction, screenshots.

## Completed
- P0-01 Verified: lean scaffold (CLAUDE.md, 8 skills, docs, manifests, .gitignore, git). Commit 213f5d0.
- P0-02 Verified: master prompt condensed into `docs/PROJECT_CONTEXT.md`.
- P1-01 Verified: source inventory (`scripts/audit/inspect_sources.py`) — WXR, SQL, uploads listing.
- P1-02 Verified: live URL discovery (`scripts/audit/discover_urls.py`) — 82 URLs, all 200.

## Metrics (from inventories)
Pages discovered: 38 pages + 23 portfolio + 7 portfolio categories + 1 music album · Assets in uploads: 15,478
files · WP attachments: 1,371 · Pages migrated: 0 · Assets mapped: 0

## Blockers / decisions needed
- B1 Theme files (Novo + novo-child) not provided — needed for exact CSS/JS behaviour reference (live computed styles can substitute partly).
- B2 Decide fate of demo/unused pages: /agency/ /blog-horizontal/ /horizontal/ /services/ /recording-studio/ /contacts-2/ /shop/ /cart/ /checkout/ /my-account/ (proposal: exclude + 301 to relevant section after crawl confirms they are demo content).
- B3 Accounts not yet available: GitHub repo, Vercel, Sanity project, Neon project, email provider.
- B4 Owner should audit live WordPress (hidden casino links + wp-file-manager) — see WEBSITE_AUDIT S1–S3.

## Known issues
(none yet)

## Next action
Install Playwright locally (scripts workspace) and build the cached crawler (`scripts/audit/crawl.ts`): HTML snapshot, extracted content/SEO JSON, menu link resolution, screenshots at 7 viewports for priority templates first.
