// Refresh the live site's cached Sanity content now (same signed call the Sanity publish webhook makes).
// Usage: node scripts/qa/revalidate.mjs [site url]   Secret is read from web/.env.webhook.local and never printed.
import {createHmac} from 'node:crypto'
import {readFileSync} from 'node:fs'

const site = process.argv[2] ?? 'https://doug-silton-re.vercel.app'
const secret = readFileSync(new URL('../../web/.env.webhook.local', import.meta.url), 'utf8').match(/^SANITY_REVALIDATE_SECRET=(\S+)/m)[1]
const body = JSON.stringify({_id: 'manual', _type: 'manual'})
const t = Date.now()
const v1 = createHmac('sha256', secret).update(`${t}.${body}`).digest('base64url')
const res = await fetch(`${site}/api/revalidate/`, {
  method: 'POST',
  headers: {'content-type': 'application/json', 'sanity-webhook-signature': `t=${t},v1=${v1}`},
  body,
})
console.log(res.status, await res.text())
