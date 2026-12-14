// Press & Promoters (wp-page-3730): the crawl only saw the password form, so the migration flagged the real sections hidden.
// Run only with the password gate live: npx sanity exec scripts/unhidePressPromoters.ts --with-user-token [-- --write]
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2025-02-19'})
async function run() {
  const doc = await client.getDocument('wp-page-3730')
  if (!doc) throw new Error('page not found')
  const keys = ['hideOnDesktop', 'hideOnTablet', 'hideOnMobile']
  const paths = (doc.sections as {_key: string; box?: Record<string, unknown>}[]).flatMap((s) =>
    keys.filter((k) => s.box?.[k]).map((k) => `sections[_key=="${s._key}"].box.${k}`),
  )
  console.log('unset', paths.length, 'flags')
  if (process.argv.includes('--write') && paths.length) {
    await client.patch(doc._id).ifRevisionId(doc._rev).unset(paths).commit()
    console.log('written')
  }
}
run().catch((e) => {
  console.error(e)
  process.exit(1)
})
