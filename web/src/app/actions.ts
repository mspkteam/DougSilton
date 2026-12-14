'use server'
import {createHash} from 'node:crypto'
import {and, count, eq, gt} from 'drizzle-orm'
import {headers} from 'next/headers'
import {getDb} from '@/db'
import {enquiries} from '@/db/schema'

export type EnquiryState = {status: 'idle' | 'success' | 'error'; message?: string}

const SERVICES = new Set(['Dance', 'Photography', 'Videography', 'Other'])
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const sha = (s: string) => createHash('sha256').update(s).digest('hex')
const str = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? '').trim().slice(0, max)

/** Booking form (replaces JetFormBuilder form 3880). Stores to Neon `public.enquiries`; email is deferred (owner decision). */
export async function submitEnquiry(_prev: EnquiryState, fd: FormData): Promise<EnquiryState> {
  if (str(fd, 'website', 200)) return {status: 'success'} // honeypot: pretend success
  const name = str(fd, 'name', 200)
  const email = str(fd, 'email', 320).toLowerCase()
  const phone = str(fd, 'phone', 50)
  const serviceType = str(fd, 'service_type', 50)
  const serviceOption = str(fd, 'service_option', 200) || null
  const message = str(fd, 'message', 5000) || null
  if (!name || !email || !phone) return {status: 'error', message: 'Please fill in all required fields.'}
  if (!EMAIL.test(email)) return {status: 'error', message: 'Please enter a valid email address.'}
  if (!SERVICES.has(serviceType)) return {status: 'error', message: 'Please select a service.'}

  const secret = process.env.HCAPTCHA_SECRET
  if (secret) {
    const response = str(fd, 'h-captcha-response', 10000)
    const ok =
      !!response &&
      (await fetch('https://api.hcaptcha.com/siteverify', {method: 'POST', body: new URLSearchParams({secret, response})})
        .then((r) => r.json() as Promise<{success?: boolean}>)
        .then((r) => r.success === true, () => false))
    if (!ok) return {status: 'error', message: 'Please complete the captcha.'}
  }

  let db: ReturnType<typeof getDb>
  try {
    db = getDb()
  } catch {
    return {status: 'error', message: 'Something went wrong. Please try again.'}
  }
  const h = await headers()
  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0].trim()
  const salt = process.env.ENQUIRY_IP_SALT
  const ipHash = ip && salt ? sha(ip + salt) : null
  if (ipHash) {
    const [{n}] = await db
      .select({n: count()})
      .from(enquiries)
      .where(and(eq(enquiries.ipHash, ipHash), gt(enquiries.createdAt, new Date(Date.now() - 60 * 60 * 1000))))
    if (n >= 5) return {status: 'error', message: 'Too many submissions. Please try again later.'}
  }
  const day = new Date().toISOString().slice(0, 10)
  try {
    await db
      .insert(enquiries)
      .values({name, email, phone, serviceType, serviceOption, message, sourcePath: '/contact-and-booking/', dedupeKey: sha(`${email}|${message ?? ''}|${day}`), ipHash})
      .onConflictDoNothing({target: enquiries.dedupeKey})
  } catch {
    return {status: 'error', message: 'Something went wrong. Please try again.'}
  }
  return {status: 'success'}
}
