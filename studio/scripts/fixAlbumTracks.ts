// WordPress had "CONNECTION Live" and "DJ'S GOT US FALLIN" pointing at the Red Solo Cup file. Owner approved the fix 2026-12-14.
// Run: npx sanity exec scripts/fixAlbumTracks.ts --with-user-token [-- --write]
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2025-02-19'})
const FIX: Record<string, string> = {
  '680fb23e46a7f': 'CONNECTION-LIVE-The-Blind-Deer-Project-7_20_10.mp3',
  '680fb2cb570a3c': 'DJ_S-GOT-US-FALLIN_-LIVE-The-Blind-Deer-Project-7_20_10.mp3',
}
async function run() {
  const doc = await client.getDocument('wp-album-6224')
  if (!doc) throw new Error('album not found')
  let patch = client.patch(doc._id).ifRevisionId(doc._rev)
  for (const [key, name] of Object.entries(FIX)) {
    const track = doc.tracks.find((t: {_key: string}) => t._key === key)
    const ids: string[] = await client.fetch('*[_type=="sanity.fileAsset" && originalFilename==$name]._id', {name})
    if (!track || ids.length !== 1) throw new Error(`${key}: track ${!!track}, assets ${ids.length}`)
    console.log(track.title, ':', track.file?.asset?._ref, '->', ids[0])
    patch = patch.set({[`tracks[_key=="${key}"].file.asset._ref`]: ids[0]})
  }
  if (process.argv.includes('--write')) {
    await patch.commit()
    console.log('written')
  }
}
run().catch((e) => {
  console.error(e)
  process.exit(1)
})
