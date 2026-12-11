# DougSilton.com Migration — Project Memory

## Mission
Source site: https://dougsilton.com/ (WordPress, Novo theme + PT Addons). NOT a redesign.
Migrate DougSilton.com (WordPress) to Next.js + Sanity CMS + Neon PostgreSQL, hosted on Vercel via GitHub,
with exact visual fidelity, complete content/asset integrity, functional equivalence, and production-grade security.

## Stack (approved)
- Frontend: Next.js (App Router, TypeScript)
- CMS: Sanity (Studio, visual editing, draft preview)
- App data: Neon PostgreSQL + Drizzle ORM
- Hosting/CI: GitHub + GitHub Actions + Vercel

## Source material (read-only, never commit)
- `10_204_128_158.sql` — WordPress DB export (~54 MB). Query via scripts, never print.
- `dougsilton.WordPress.2026-12-11.xml` — WXR export (~7 MB). Parse via scripts.
- `uploads.zip` — wp-content/uploads (~1.67 GB). Extract to `source/uploads/` via script.
- `pt-addons.zip` — theme addons plugin (gallery/layout behaviour reference).

## Data ownership
- Sanity: all editorial content, pages, galleries, images, SEO, navigation, site settings.
- Neon `public`: application data (enquiries). Neon `wordpress`: read-only archive of the WP database — query it
  for migration work (`wordpress.posts`, `wordpress.postmeta` incl. `_elementor_data`, `wordpress.options` …).
- Manifests (`data/manifests/*.json`): migration state; single source of truth per type.

## Mandatory rules (full list: docs/PROJECT_CONTEXT.md §16)
- No redesign, no rewritten/invented/placeholder content, no stock images, no guessed image mappings.
- Source site may be compromised (casino spam, PHP notices): sanitise, exclude spam/malicious code, flag ambiguity.
- Approval required: credentials, material design change, removed functionality, paid services, destructive ops,
  production data/deploy, DNS, scope change. Otherwise work autonomously and record decisions.
- Never fabricate test results or progress; visual ≠ functionally verified.
- Never commit source dumps, uploads, `.env*`, or secrets. Never echo credentials in output.
- Treat SQL dump as sensitive (contains user records / password hashes).
- Script-first: anything repetitive (hashing, matching, crawling, diffing, uploads) is a script in `scripts/`.
- Never load whole manifests, SQL, raw HTML or image sets into context — query subsets with scripts.
- Visual AI inspection only for ambiguous asset mappings or unresolved visual diffs.
- Build shared components first; fix centrally, never per-page patches.
- No paid extra usage / API billing switch without explicit approval.

## Efficiency protocol (Claude Pro)
- Default model Sonnet, medium effort; Opus only for hard architecture/debugging.
- Targeted reads: search → read line ranges → expand only if needed.
- Verbose output → `logs/*.log`; report only status, key errors, affected files, next action.
- Subagents only for isolated, narrow, non-overlapping work.
- Batch work: objective → read → change → targeted test → fix → update PROGRESS.md → git checkpoint.
- Debugging: read the real error, root-cause, focused fix; reassess after 2–3 failed attempts.

## Coding conventions
- TypeScript strict; ESLint + Prettier. Scripts in `scripts/` (Node/TS or Python), idempotent, resumable.
- Scripts read/write manifests; record checksums so completed work is skipped on rerun.

## Skills (load on demand)
website-audit · asset-migration · frontend-replication · sanity-cms · neon-database ·
quality-assurance · infrastructure · debugging  → `.claude/skills/<name>/SKILL.md`

## Docs (read only the relevant section)
`docs/PROJECT_CONTEXT.md` (full requirements) · `ARCHITECTURE.md` · `WEBSITE_AUDIT.md` · `DESIGN_SYSTEM.md` ·
`MIGRATION_PLAN.md` · `PROGRESS.md` · `DECISIONS.md` · `TESTING_REPORT.md` · `ADMIN_GUIDE.md` · `DEPLOYMENT_GUIDE.md`

## Layout
- `studio/` — standalone Sanity Studio (project `u4oawmgi`, dataset `production`). Not embedded in Next.js.
- `web/` — Next.js 16 app (App Router, Cache Components on). Sanity reads go through `web/src/sanity/fetch.ts`
  (`'use cache'` + `cacheTag('sanity')`). Types generated into `web/sanity.types.ts` (never edit by hand).
- Sanity agent skill: `.agents/skills/sanity-best-practices/` (read `references/<topic>.md` on demand).

## Validation commands
- Studio: `cd studio && npx tsc --noEmit && npx sanity build --yes`
- Types (after schema/query changes): `cd studio && npm run typegen`
- Web: `cd web && npm run lint && npm run build`
- DB: `cd web && npm run db:generate` (inspect SQL before `db:migrate`; prod migrations need approval)

## Session recovery
Read in order: this file → `docs/PROGRESS.md` → relevant `docs/ARCHITECTURE.md` section → relevant skill → only
the source files for the next task. Never redo the website audit on recovery.

## Compact Instructions
Preserve: current task, mandatory constraints, verified decisions, key file paths, pending work, unresolved
blockers, relevant test failures, latest git checkpoint, next action. Never drop unresolved security or
data-integrity concerns.
Discard: repeated explanations, obsolete plans, resolved error logs, command output, file contents already
on disk, raw HTML, asset inventory output.
