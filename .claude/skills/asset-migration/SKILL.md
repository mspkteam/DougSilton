---
name: asset-migration
description: Inventory, match, deduplicate and upload WordPress media (uploads.zip) to Sanity — hashing, variant detection, gallery mapping, unresolved-asset reports. Use for any image/media mapping or upload work.
---
# Asset migration
Matching order (stop at first confident match):
1. Exact WP media URL → local path. 2. Attachment ID + `_wp_attachment_metadata`. 3. Normalised filename
(strip `-WxH`, `-scaled`, `-e123`). 4. Dimensions. 5. SHA-256. 6. Perceptual hash. 7. Group size variants under one original.
8. Write unresolved items to a report. 9. Visual AI only for unresolved groups, via labelled contact sheets.
Rules:
- Outputs: `data/manifests/assets.json` (inventory + checksums), `asset-usages.json` (asset → pages/galleries).
- Upload originals only (largest/unscaled); Sanity generates sizes. Preserve alt/caption/title.
- Uploads are idempotent: record Sanity asset id per checksum in `migration-status.json`; skip done items.
- Never load image files or full manifests into context.
