import {buildRoutes, type RouteDoc} from './routes'
import {cacheLife, cacheTag} from 'next/cache'
import {client} from './client'
import {DOC_QUERY, GLOBALS_QUERY, PAGES_QUERY, ROUTES_QUERY} from './queries'
import type {Album, Navigation, Node, PopupDoc, PortfolioLite} from '@/render/types'

// All Sanity reads are cached and tagged "sanity" so a publish webhook can revalidate them.


export async function getPages() {
  'use cache'
  cacheTag('sanity')
  cacheLife('hours')
  return client.fetch(PAGES_QUERY)
}

/** path ("/dance/memory-lane/") <-> document id, mirroring WordPress permalinks. */
export async function getRoutes() {
  'use cache'
  cacheTag('sanity')
  cacheLife('hours')
  const r = (await client.fetch(ROUTES_QUERY)) as {docs: RouteDoc[]; home: string | null}
  return buildRoutes(r.docs, r.home)
}

export async function getDoc<T = Record<string, unknown>>(id: string) {
  'use cache'
  cacheTag('sanity', `doc:${id}`)
  cacheLife('hours')
  return (await client.fetch(DOC_QUERY, {id})) as T | null
}

export type Globals = {
  settings: {siteName?: string; tagline?: string; preloader?: {show?: boolean; staticWord?: string; words?: string[]}} | null
  header: Record<string, unknown> | null
  footer: {sections?: Node[]; wpId?: number} | null
  navigations: Navigation[]
  popups: PopupDoc[]
  portfolios: PortfolioLite[]
  categories: {_id: string; title: string; slug: string; wpId?: number}[]
  albums: Album[]
}

export async function getGlobals() {
  'use cache'
  cacheTag('sanity')
  cacheLife('hours')
  return (await client.fetch(GLOBALS_QUERY)) as unknown as Globals
}
