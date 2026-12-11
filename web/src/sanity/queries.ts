import {defineQuery} from 'next-sanity'

/** Every routable document with the slugs needed to build its WordPress-compatible path. */
export const ROUTES_QUERY = defineQuery(`{
  "docs": *[_type in ["page", "portfolio", "portfolioCategory"] && defined(slug.current) && !(_id in path("drafts.**"))]{
    _id, _type, "slug": slug.current,
    "p1": parent->slug.current, "p2": parent->parent->slug.current, "p3": parent->parent->parent->slug.current
  },
  "home": *[_id == "siteSettings"][0].homepage._ref
}`)

export const DOC_QUERY = defineQuery(`*[_id == $id][0]`)

/** Site-wide data used by chrome and blocks (menus, portfolio tiles, albums, popups). */
export const GLOBALS_QUERY = defineQuery(`{
  "settings": *[_id == "siteSettings"][0],
  "header": *[_id == "header"][0],
  "footer": *[_id == "footer"][0],
  "navigations": *[_type == "navigation" && !(_id in path("drafts.**"))],
  "popups": *[_type == "popup" && !(_id in path("drafts.**"))],
  "portfolios": *[_type == "portfolio" && !(_id in path("drafts.**"))]{
    _id, title, "slug": slug.current, coverImage, categories, externalLink, gallery, wpId
  },
  "categories": *[_type == "portfolioCategory" && !(_id in path("drafts.**"))]{_id, title, "slug": slug.current, wpId},
  "albums": *[_type == "album" && !(_id in path("drafts.**"))]
}`)

/** Kept for the Studio TypeGen smoke test. */
export const PAGES_QUERY = defineQuery(
  `*[_type == "page" && defined(slug.current)] | order(title asc){ _id, title, "slug": slug.current }`,
)
