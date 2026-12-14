'use server'
import {createHmac, timingSafeEqual} from 'node:crypto'
import {sql} from 'drizzle-orm'
import {cookies} from 'next/headers'
import {getDb} from '@/db'
import {PROTECTED_WP_IDS} from '@/render/protectedIds'

export type UnlockState = {error?: string}

// The password stays in the database (the archived WordPress post_password); it is never sent to the browser or Sanity.
async function passwordFor(id: number) {
  const res = await getDb().execute(sql`select post_password as p from wordpress.posts where "ID" = ${id}`)
  const rows = (Array.isArray(res) ? res : (res as unknown as {rows: unknown[]}).rows) as {p?: string}[]
  return rows[0]?.p || null
}
const token = (id: number, password: string) => createHmac('sha256', password).update(`unlock:${id}`).digest('hex')
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

/** Fails closed: any error keeps the page locked. */
export async function isUnlocked(id: number): Promise<boolean> {
  const c = (await cookies()).get(`ds_unlock_${id}`)?.value
  if (!c) return false
  try {
    const p = await passwordFor(id)
    return !!p && same(c, token(id, p))
  } catch {
    return false
  }
}

export async function unlock(_prev: UnlockState, fd: FormData): Promise<UnlockState> {
  const id = Number(fd.get('id'))
  if (!PROTECTED_WP_IDS.has(id)) return {error: 'Something went wrong. Please try again.'}
  let p: string | null
  try {
    p = await passwordFor(id)
  } catch {
    return {error: 'Something went wrong. Please try again.'}
  }
  if (!p || !same(token(id, String(fd.get('post_password') ?? '').trim()), token(id, p))) return {error: 'Incorrect password. Please try again.'}
  ;(await cookies()).set(`ds_unlock_${id}`, token(id, p), {httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 10 * 24 * 3600})
  return {}
}
