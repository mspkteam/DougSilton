# Admin Guide — editing DougSilton.com

## Where to edit
- **Sanity Studio:** https://dougsilton.sanity.studio (hosted by Sanity; sign in with the account you were invited with).
- Access is managed at https://www.sanity.io/manage → project `u4oawmgi` → **Members** → Invite (role *Editor* for content
  editors, *Administrator* for people who manage members).

## What you can edit
| Studio section | What it controls |
|---|---|
| Pages | Every page: sections, headings, text, images, buttons, videos, booking form, SEO title/description, "Hide footer" |
| Portfolio projects | Project pages: title, cover image, gallery photos (order = drag), categories, external link |
| Portfolio categories | Category archive pages (`/pt-portfolio-category/...`) |
| Menus | Header menu and section menus (Dance, Photography, Adventure, Productions, Flow Arts) |
| Popups | Popup windows opened by buttons |
| Music albums | Audio albums on the Productions pages |
| Site settings | Site name, homepage, loading-screen words, menu shown under portfolio titles |
| Header / Footer | Logo text, side panel, social links, copyright line |
| Redirects | Old URL → new URL rules |

## Publishing
1. Edit a document — changes are saved automatically as a **draft** (not visible on the website).
2. Press **Publish**. The website refreshes within a few seconds (Sanity → Vercel webhook).
3. **History** (clock icon, top right of a document) restores any earlier version.

## Images
- Upload in the image field; set the **hotspot** so crops keep the subject.
- Always fill **Alt text** (it is also shown as the hover caption on photo galleries).

## Good to know
- The calendar panel on the homepage banner shows the Google Calendar set in the banner's *Calendar embed URL*.
- Booking-form enquiries are stored in the database (Neon, table `enquiries`). Email notification is not set up yet.
- Developers: content structure lives in `studio/schemaTypes`; redeploy Studio with `cd studio && npx sanity deploy`.
