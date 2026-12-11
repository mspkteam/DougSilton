export type RouteDoc = {_id: string; _type: string; slug: string; p1?: string | null; p2?: string | null; p3?: string | null}

/** Single source of URL rules (WordPress permalink structure). Used by pages and the 404 proxy. */
export function buildRoutes(docs: RouteDoc[], home: string | null) {
  const byId: Record<string, string> = {}
  const byPath: Record<string, {id: string; type: string}> = {}
  for (const d of docs) {
    let path: string
    if (d._type === 'portfolio') path = `/pt-portfolio/${d.slug}/`
    else if (d._type === 'portfolioCategory') path = `/pt-portfolio-category/${d.slug}/`
    else path = '/' + [d.p3, d.p2, d.p1, d.slug].filter(Boolean).join('/') + '/'
    if (d._id === home) path = '/'
    byId[d._id] = path
    byPath[path] = {id: d._id, type: d._type}
  }
  return {byId, byPath, home}
}
