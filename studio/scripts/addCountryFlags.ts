// Adds missing flag emoji to the "Countries Traveled" list (Adventure page, text block 58813f0).
// Run: npx sanity exec scripts/addCountryFlags.ts --with-user-token [-- --write]
import {readFileSync} from 'node:fs'
import {getCliClient} from 'sanity/cli'

const flags: Record<string, string> = JSON.parse(readFileSync('../scripts/migration/country_flags.json', 'utf8'))
const emoji = (cc: string) => String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
const client = getCliClient({apiVersion: '2025-02-19'})

type Any = Record<string, any>
const find = (n: any): Any | undefined => {
  if (Array.isArray(n)) return n.map(find).find(Boolean)
  if (n && typeof n === 'object') return n._key === '58813f0' ? n : Object.values(n).map(find).find(Boolean)
}
async function run() {
  const doc = await client.getDocument('wp-page-3549')
  const block = find(doc?.sections)
  if (!doc || !block) throw new Error('countries block not found')
  let added = 0
  for (const b of block.content)
    for (const c of b.children)
      c.text = c.text
        ?.split('\n')
        .map((line: string) => {
          if (/[\u{1F1E6}-\u{1F1FF}]{2}|\u{1F3F4}/u.test(line)) return line
          const m = line.match(/^(\d+\.\s+)(.*)$/)
          const name = m && Object.keys(flags).find((k) => m[2].startsWith(k))
          if (!m || !name) return line
          added++
          const out = `${m[1]}${name} ${emoji(flags[name])}${m[2].slice(name.length)}`
          console.log(out)
          return out
        })
        .join('\n')
  console.log('added', added)
  if (process.argv.includes('--write')) {
    await client.patch(doc._id).ifRevisionId(doc._rev).set({sections: doc.sections}).commit()
    console.log('written')
  }
}
run().catch((e) => {
  console.error(e)
  process.exit(1)
})
