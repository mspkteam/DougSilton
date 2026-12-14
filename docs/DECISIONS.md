# Decisions

| Date | Decision | Reason |
|---|---|---|
| 2026-12-11 | Consolidated 8 skills + 10 docs + JSON manifests | Claude Pro token-efficiency protocol |
| 2026-12-11 | Source dumps stay in root, git-ignored | Sensitive (PII/hashes) and large |
| 2026-12-11 | Master prompt condensed into docs/PROJECT_CONTEXT.md; .claude/rules folded into CLAUDE.md + PROJECT_CONTEXT §16 | Efficiency protocol overrides inventory size |
| 2026-12-11 | Page content will be extracted from `_elementor_data` (postmeta JSON) + live HTML, not `post_content` | Site built with Elementor |
| 2026-12-11 | widget_block option and form-submission records excluded from migration | Contain verified hidden casino spam (WEBSITE_AUDIT S1–S2) |
| 2026-12-11 | Popups (jet-popup), header/footer builder posts will not be public routes | Builder internals; rebuild as components |
| 2026-12-11 | Side-by-side `studio/` + `web/`; Studio standalone, not embedded at /studio | User's Sanity setup instructions (overrides master prompt's embedded route) |
| 2026-12-11 | Next 16 Cache Components: Sanity reads via `'use cache'` functions tagged `sanity` | Required by Cache Components; enables tag revalidation from publish webhook |
| 2026-12-11 | `trailingSlash: true` in Next config | Matches WordPress `/%postname%/` URLs |
| 2026-12-11 | GitHub repo stays public | Owner decision; keep secrets and source dumps out of git |
| 2026-12-11 | Neon via `@neondatabase/serverless` HTTP driver + Drizzle; migrations with drizzle-kit using unpooled URL | Serverless-friendly on Vercel; pgbouncer unsuitable for DDL |
| 2026-12-11 | `enquiries` stores hashed IP + dedupe key, no raw IP | Rate limiting / duplicate protection with minimal personal data |
| 2026-12-11 | WordPress DB imported into Neon schema `wordpress` (read-only archive, prefix stripped); drizzle-kit limited to `public` | Owner request; single queryable migration source; app data stays isolated in `public` |
| 2026-12-11 | Exclude 10 demo pages (agency, blog-horizontal, horizontal, services, recording-studio, contacts-2, shop, cart, checkout, my-account) | Owner decision |
| 2026-12-11 | Email provider deferred | Owner decision |
| 2026-12-11 | No manual screenshots during audit; layouts from Elementor data + one cached scrape; screenshots only for automated final comparison | Owner request; token efficiency |
| 2026-12-11 | uploads.zip names are double-encoded (UTF-8 → cp866 → UTF-8 → read as cp437); listing script reverses it | Needed to match macOS screenshot names (U+202F) |
| 2026-12-11 | Content import via Python → NDJSON (`_sanityAsset: image@file://…`) + `sanity dataset import --replace` | Uses logged-in CLI auth (no write token to manage), deterministic `_id`s make it idempotent, assets uploaded by the CLI |
| 2026-12-11 | Theme zip not used (owner: infected). Design taken from live compiled CSS + theme options in DB | Safer, sufficient for fidelity |
| 2026-12-11 | Internal links that WordPress resolves via `redirect_guess_404_permalink` (verified live: /memory-lane/ → /dance/memory-lane/) are migrated as references to the page they land on; links that 404 on live (/about-me/, /flow-arts/) kept unchanged and flagged | Functional equivalence, no guessing beyond WP's own rule |
| 2026-12-11 | Grid references to deleted projects/terms (4324, 4326, 3739, 3741, term 36) dropped | Elementor/WP skip them when rendering |
| 2026-12-11 | Self-hosted PDF iframes (resumes, contracts) → new `pdfEmbed` block with the PDF as a Sanity file; other HTML embeds only for allow-listed iframe hosts | Keep PDFs in CMS; no arbitrary HTML |
| 2026-12-11 | Header modelled as structured fields (logo text, menu, side-panel toggle) mirroring Novo header builder 1747 | Builder has no Elementor tree |
| 2026-12-11 | Link object: with a page reference, `url` holds only the suffix (`?query` / `#anchor`) | Preserves booking-form prefill query (`?service_type=…`) |
| 2026-12-11 | Theme social links (`#` placeholders) not migrated | Placeholder content |
| 2026-12-11 | Frontend renders Elementor-compatible DOM and reuses the live site's original CSS (bundled), with per-element CSS generated from Sanity fields | Exact visual fidelity with least custom CSS; no redesign |
| 2026-12-11 | Roboto font URLs on live point to a dead staging host, so visitors see the fallback sans-serif; Roboto is NOT loaded (superseded the earlier choice to load it) | Exact fidelity with what visitors see; owner may opt in to Roboto later |
| 2026-12-11 | Elements in `_elementor_data` that live does not output are migrated but hidden on all devices | Match live; keep content editable |
| 2026-12-11 | Unknown URLs → 404 via `src/proxy.ts` route check (fails open if Sanity unreachable) | Correct status codes for SEO (K1) |
| 2026-12-11 | Booking form stores to Neon only; email notification deferred until owner chooses a provider | Paid service / credentials need approval |
| 2026-12-11 | Live theme JS behaviours reproduced in `SiteBehaviors` (no jQuery): menu `min` (>7 items), `visible_menu`/burger at 1198px, `is-mobile-body`, main min-height, isotope-style masonry for portfolio grids + filter buttons | Live layout depends on them |
| 2026-12-11 | WPCode snippets reproduced as CMS data: 8543 portfolio-page menu → `siteSettings.portfolioMenu`; 5016 calendar → `banner.calendarEmbedUrl`; 8562 alt-text hover caption → CSS + client. 9195 (form prefill) already covered; 8541/7125/7126/8236/9544 not needed or covered | Functional equivalence, editable |
| 2026-12-11 | Converter applies a subset of WordPress `wptexturize` (dashes, ellipsis, apostrophes) to text-editor content and post titles; bare text-editor HTML (no `<p>`) flagged `plain`; heading entities unescaped; per-page `hideFooter` from Novo meta `footer=disabled` | Match live rendering |
| 2026-12-14 | Owner request: portfolio photo galleries are masonry (3/2/1 columns, `layoutPortfolios`); project-cover grids unchanged | Deliberate improvement on live (aligned rows with gaps) |
| 2026-12-14 | Audio players draw MediaElement-style controls in React (`JetAudio`); live shows none because its JS fails | Owner request: audio must work |
| 2026-12-14 | PDFs load only when their popup opens; phones/tablets draw pages with pdf.js via the same-origin rewrite `/api/pdf/*` (Sanity CDN blocks cross-origin fetch), desktop keeps the native viewer | Mobile browsers cannot scroll PDFs in iframes |
| 2026-12-14 | Flag emoji rendered as self-hosted Twemoji SVGs (CC-BY 4.0); 21 missing flags added in Sanity (`studio/scripts/addCountryFlags.ts`) and in the converter. St Martin = French flag, Eleuthera = Bahamas | Windows has no flag glyphs; owner request |
| 2026-12-14 | Client has Studio access: do NOT run `sanity dataset import --replace` again without checking for edits first; patch single documents | Would overwrite client edits |
| 2026-12-14 | Album tracks CONNECTION Live and DJ'S GOT US FALLIN repointed from the Red Solo Cup file to their own recordings (`studio/scripts/fixAlbumTracks.ts` + converter) | Error in WordPress; owner approved |
| 2026-12-14 | Elementor background x/y offsets applied only when position is "initial" (About portrait was cut off); Sanity client uses the live API (`useCdn: false`) because all reads are cached by Next; `scripts/qa/revalidate.mjs` refreshes the site manually | Fidelity; edits must not be re-cached stale |
| 2026-12-14 | QA report (12 Dec): sideways home slider, loader on first page only, back-to-top, original popup settings, portfolio menu wrap on mobile, side-panel icons, social links 40px higher | QA |
| 2026-12-14 | Press & Promoters (3730) and Marketing Videos (3745) are gated on the server; password read from `wordpress.posts.post_password` in Neon (never in code/Sanity). Limitation: the Sanity dataset is public, so its raw content is still readable through the Sanity API | Matches WordPress; owner request |
| 2026-12-14 | hCaptcha is off until `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` and `HCAPTCHA_SECRET` are set in Vercel (then redeploy) | Needs the owner's hCaptcha account |
