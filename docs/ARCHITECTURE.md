# Architecture

## Content model (Sanity) — mirrors what the site actually uses (`data/audit/settings_inventory.json`)
- `page` / `portfolio` documents hold `sections[]`: a tree of **layout boxes** (`layoutBox` = Elementor flex container)
  containing child boxes and **blocks**. Element IDs are kept as `_key` for traceability.
- Blocks (one schema + one React component each): heading (incl. yprm_heading), richText (text-editor), image, video,
  button (button + yprm_button), iconList, divider, spacer, gallery (image-gallery / pt_gallery), portfolioGrid
  (yprm_portfolio / portfolio), audioPlayer (jet-audio), iconBox, banner (yprm_banner), musicAlbum, bookingForm,
  menu (jet-mega-menu → navigation doc), htmlEmbed (sanitised; iframes only from allow-listed hosts).
- Style: only settings present in the source are modelled — layout (direction/justify/align/gap/wrap/width/min-height),
  spacing, background (colour/image/position/size), shadow, visibility, typography, colour, alignment.
  Responsive values are `{desktop, tablet, mobile}`. Style fields live in a collapsed "Layout & style" group.
- Singletons: siteSettings (logo, preloader words, social, default SEO), header, footer. Collections: navigation
  menus, popups, redirects.

## Rendering (Next.js)
- `SectionRenderer` walks the tree → `LayoutBox` (flex, CSS vars per breakpoint) → block registry.
- Styles generated as scoped CSS from the stored values (one stylesheet per page, no inline per-element JS).
- Fonts self-hosted via `next/font`. Images via Sanity CDN with original dimensions.

## Migration
`scripts/migration/elementor_to_sanity.py`: Neon `wordpress` → `data/cache/sanity/import.ndjson` + `report.json` (deterministic IDs `wp-<type>-<id>`; link `url` = suffix when `page` is set),
images uploaded once by checksum (from `assets.json`), dry-run first, idempotent.

## Data
Neon `public.enquiries` for booking form; `wordpress` schema is a read-only archive.
