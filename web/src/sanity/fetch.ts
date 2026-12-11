import {cacheLife, cacheTag} from 'next/cache'
import {client} from './client'
import {PAGE_QUERY, PAGES_QUERY} from './queries'

// All Sanity reads are cached and tagged "sanity" so a publish webhook can revalidate them.

export async function getPages() {
  'use cache'
  cacheTag('sanity')
  cacheLife('hours')
  return client.fetch(PAGES_QUERY)
}

export async function getPage(slug: string) {
  'use cache'
  cacheTag('sanity', `page:${slug}`)
  cacheLife('hours')
  return client.fetch(PAGE_QUERY, {slug})
}
