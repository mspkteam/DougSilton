import Link from 'next/link'
import {getPages} from '@/sanity/fetch'

// Temporary smoke-test page: lists Sanity pages until the replicated homepage is built.
export default async function Home() {
  const pages = await getPages()

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="mb-4 text-2xl">Doug Silton</h1>
      {pages.length === 0 ? (
        <p>No pages in Sanity yet.</p>
      ) : (
        <ul>
          {pages.map((p) => (
            <li key={p._id}>
              <Link href={`/${p.slug}/`}>{p.title}</Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
