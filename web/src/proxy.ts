import {NextResponse, type NextRequest} from 'next/server'
import {ROUTES_QUERY} from './sanity/queries'
import {buildRoutes, type RouteDoc} from './sanity/routes'

// Unknown URLs must return a real 404 status (the streamed page shell would otherwise answer 200).
// The route list is read from the Sanity CDN and kept in memory for a minute.
const TTL = 60_000
let cache: {at: number; paths: Set<string>} | null = null

async function knownPaths() {
  if (cache && Date.now() - cache.at < TTL) return cache.paths
  const project = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET
  const url = `https://${project}.apicdn.sanity.io/v2026-12-11/data/query/${dataset}?query=${encodeURIComponent(ROUTES_QUERY)}&perspective=published`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Sanity routes query failed: ${res.status}`)
  const {result} = (await res.json()) as {result: {docs: RouteDoc[]; home: string | null}}
  cache = {at: Date.now(), paths: new Set(Object.keys(buildRoutes(result.docs, result.home).byPath))}
  return cache.paths
}

export async function proxy(req: NextRequest) {
  const raw = req.nextUrl.pathname
  const path = decodeURIComponent(raw.endsWith('/') ? raw : `${raw}/`)
  try {
    if ((await knownPaths()).has(path)) return NextResponse.next()
  } catch {
    return NextResponse.next() // fail open: never take the site down because the lookup failed
  }
  return NextResponse.rewrite(new URL('/_not-found', req.url), {status: 404})
}

export const config = {
  // everything except Next internals, bundled legacy assets and the favicon (so /wp-login.php etc. also 404)
  matcher: ['/((?!_next/|legacy/|favicon\\.ico$).*)'],
}
