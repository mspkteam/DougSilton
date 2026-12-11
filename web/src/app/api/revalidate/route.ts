import {revalidateTag} from 'next/cache'
import {type NextRequest, NextResponse} from 'next/server'
import {parseBody} from 'next-sanity/webhook'

// Sanity publish webhook → refresh every cached Sanity read (all reads are tagged "sanity").
// The webhook is signed with SANITY_REVALIDATE_SECRET; unsigned or wrongly signed calls are rejected.
export async function POST(req: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET
  if (!secret) return NextResponse.json({message: 'Revalidation not configured'}, {status: 500})
  try {
    const {isValidSignature, body} = await parseBody<{_id?: string; _type?: string}>(req, secret)
    if (!isValidSignature) return NextResponse.json({message: 'Invalid signature'}, {status: 401})
    revalidateTag('sanity', {expire: 0})
    return NextResponse.json({revalidated: true, id: body?._id ?? null})
  } catch {
    return NextResponse.json({message: 'Bad request'}, {status: 400})
  }
}
