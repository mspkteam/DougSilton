'use client'
import Link from 'next/link'
import {useActionState} from 'react'
import {unlock, type UnlockState} from '@/app/protected'

/** Password form as on the original site (theme markup + its custom intro text). */
export function PasswordForm({id}: {id: number}) {
  const [state, action, pending] = useActionState<UnlockState, FormData>(unlock, {})
  return (
    <form className="protected-post-form ds-locked" action={action}>
      <div className="content-block">
        <div className="heading-decor">
          <h1 className="h2">PRESS &amp; PROMOTERS GALLERY</h1>
        </div>
        <div className="title">This content is password protected.</div>
        <p className="ds-locked__intro">
          Are you looking to bring Doug to your city to teach seminars or to your event for him to instruct, judge, social dance, and perform?{' '}
          <Link href="/contact-and-booking/">Contact</Link> Doug for the password and in this gallery are approved promotional photos, videos, and his weekend workshop and convention contracts.
        </p>
        <div className="text">To view it please enter your password below:</div>
      </div>
      <input type="hidden" name="id" value={id} />
      <div className="form">
        <div>
          <input name="post_password" className="input" placeholder="Type your password" aria-label="Password" type="password" required />
        </div>
        <button type="submit" className="button" aria-label="Submit" disabled={pending}>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.36 10.61h-1.18V7.18a7.18 7.18 0 0 0-14.36 0v3.43H3.64c-.69 0-1.25.55-1.25 1.24v10.9c0 .7.56 1.25 1.25 1.25h16.72c.69 0 1.24-.56 1.24-1.24V11.85c0-.69-.55-1.24-1.24-1.24ZM7.83 7.18a4.17 4.17 0 0 1 8.34 0v3.43H7.83V7.18Zm5.52 10.54v2.23a1.35 1.35 0 0 1-2.7 0v-2.23a2.18 2.18 0 1 1 2.7 0Z" />
          </svg>
        </button>
      </div>
      <p className="ds-locked__error" role="alert">{state.error}</p>
    </form>
  )
}
