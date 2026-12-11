import 'server-only'
import {neon} from '@neondatabase/serverless'
import {drizzle} from 'drizzle-orm/neon-http'
import * as schema from './schema'

let instance: ReturnType<typeof create> | undefined
function create(url: string) {
  return drizzle(neon(url), {schema})
}

/** Connects on first use, so builds and pages never need DATABASE_URL; only form submissions do. */
export function getDb() {
  // DATABASE_URL locally; on Vercel the Neon integration provides DOUGSILTON_STORAGE_DATABASE_URL
  const url = process.env.DATABASE_URL || process.env.DOUGSILTON_STORAGE_DATABASE_URL
  if (!url) throw new Error('Missing environment variable: DATABASE_URL')
  return (instance ??= create(url))
}
