import {Suspense} from 'react'
import {PortableText} from 'next-sanity'
import {notFound} from 'next/navigation'
import {getPage} from '@/sanity/fetch'

async function PageContent({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params
  const page = await getPage(slug)
  if (!page) notFound()

  return (
    <>
      <h1 className="mb-4 text-2xl">{page.title}</h1>
      {Array.isArray(page.body) && <PortableText value={page.body} />}
    </>
  )
}

export default function Page({params}: {params: Promise<{slug: string}>}) {
  return (
    <main className="mx-auto max-w-2xl p-8">
      <Suspense>
        <PageContent params={params} />
      </Suspense>
    </main>
  )
}
