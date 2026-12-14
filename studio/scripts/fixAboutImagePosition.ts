// About page portrait (box 19b854e): the migration applied a leftover Elementor x-offset (-150px / -280px) that the
// original ignores because its position is not "custom", which cut the picture off.
// Run: npx sanity exec scripts/fixAboutImagePosition.ts --with-user-token [-- --write]
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2025-02-19'})
type Any = Record<string, any>
const find = (n: any): Any | undefined => {
  if (Array.isArray(n)) return n.map(find).find(Boolean)
  if (n && typeof n === 'object') return n._key === '19b854e' ? n : Object.values(n).map(find).find(Boolean)
}
async function run() {
  const doc = await client.getDocument('wp-page-2341')
  const bg = find(doc?.sections)?.background
  if (!doc || !bg?.position) throw new Error('box not found')
  console.log('before', JSON.stringify(bg.position))
  delete bg.position.desktop
  delete bg.position.tablet
  console.log('after', JSON.stringify(bg.position))
  if (process.argv.includes('--write')) {
    await client.patch(doc._id).ifRevisionId(doc._rev).set({sections: doc.sections}).commit()
    console.log('written')
  }
}
run().catch((e) => {
  console.error(e)
  process.exit(1)
})
