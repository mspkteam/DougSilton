---
name: sanity-cms
description: Sanity content architecture — schemas, Studio configuration, content migration scripts, admin UX, draft preview, visual editing, publishing and Next.js revalidation. Use for any CMS schema, Studio or content-import work.
---
# Sanity CMS
- Schemas mirror real content types from `data/manifests/content.json` (pages, galleries, projects, settings, nav, SEO).
- Prefer reusable section/block types that map 1:1 to frontend components.
- Migration: scripts generate documents with deterministic `_id`s (e.g. `wp-post-<ID>`) so imports are idempotent.
- Rich text: convert WP HTML → Portable Text via script; log unconvertible blocks for review.
- Enable draft preview + visual editing; webhook → Next.js on-demand revalidation (tag-based).
- Admin experience: clear field titles/descriptions, validation, ordered desk structure → document in `docs/ADMIN_GUIDE.md`.
- Tokens stay in env vars; read tokens only server-side.
