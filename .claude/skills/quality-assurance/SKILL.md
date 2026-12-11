---
name: quality-assurance
description: Verification of the migration — visual regression vs. the live site, functional tests, content and asset integrity checks, SEO/redirect validation, accessibility, security and CMS acceptance testing. Use when testing or producing the testing report.
---
# Quality assurance
- Visual: Playwright screenshots of old vs new per template/breakpoint; pixel diff with threshold; review only failures (cropped).
- Content integrity: script compares titles, headings, body text, image counts per URL from manifests.
- SEO: titles, meta, canonical, OG, sitemap, robots, structured data; every old URL 200 or 301 (`redirects.json`).
- Links: broken-link crawl of the new site.
- A11y: axe-core on all templates. Performance: Lighthouse on key pages.
- Security: headers/CSP, secret scanning, dependency audit, form abuse protection.
- CMS acceptance: editor can create/edit/publish each content type and see preview.
- Targeted tests during dev; full gate at milestones. Results summary → `docs/TESTING_REPORT.md`; raw output → `logs/`.
