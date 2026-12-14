/* eslint-disable @next/next/no-img-element */
import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {Suspense} from 'react'
import {isUnlocked} from '@/app/protected'
import {PasswordForm} from '@/render/PasswordForm'
import {PROTECTED_WP_IDS} from '@/render/protectedIds'
import {Popups, Preloader, SidePanel, SiteFooter, SiteHeader} from '@/render/chrome'
import {SiteBehaviors} from '@/render/client'
import {loadSite} from '@/render/context'
import {imageInfo, imageSrcSet, imageUrl} from '@/render/media'
import {Sections} from '@/render/Sections'
import type {Node, PortfolioLite, SanityImage} from '@/render/types'
import {getDoc, getRoutes} from '@/sanity/fetch'
import {BLOCKS} from '@/render/blocks'
import {linkProps} from '@/render/link'
import type {RenderCtx} from '@/render/types'

type Params = {params: Promise<{path?: string[]}>}
type PageDoc = {_id: string; _type: string; title: string; template?: string; hideFooter?: boolean; sections?: Node[]; seo?: {title?: string; description?: string; noIndex?: boolean}; wpId?: number; gallery?: SanityImage[]}

const toPath = (segs?: string[]) => (segs?.length ? `/${segs.map(decodeURIComponent).join('/')}/` : '/')

export async function generateStaticParams() {
  const r = await getRoutes()
  return Object.keys(r.byPath).map((p) => ({path: p === '/' ? [] : p.split('/').filter(Boolean)}))
}

async function resolve(segs?: string[]) {
  const r = await getRoutes()
  const hit = r.byPath[toPath(segs)]
  if (!hit) return null
  const doc = await getDoc<PageDoc>(hit.id)
  return doc ? {doc, isHome: hit.id === r.home} : null
}

export async function generateMetadata({params}: Params): Promise<Metadata> {
  const {path} = await params
  const res = await resolve(path)
  if (!res) return {}
  const {doc, isHome} = res
  const site = 'Doug Silton'
  const title = doc.seo?.title || (isHome ? `${site} – Dance / Adventure / Photography` : `${doc.title} – ${site}`)
  return {
    title: {absolute: title},
    description: doc.seo?.description,
    alternates: {canonical: toPath(path)},
    robots: doc.seo?.noIndex || PROTECTED_WP_IDS.has(doc.wpId ?? 0) ? {index: false} : {'max-image-preview': 'large'},
    openGraph: {title: doc.title, type: 'website', locale: 'en_US', siteName: site},
  }
}

/** WPCode snippet 8543 on live: a menu (wp_nav_menu markup) appended inside the portfolio title. */
function PortfolioMenu({id, ctx}: {id?: string; ctx: Omit<RenderCtx, 'scope'>}) {
  const nav = id ? ctx.navigations[id] : undefined
  if (!nav?.items?.length) return null
  return (
    <div className="elementor-element elementor-element-fc5b1eb elementor-widget-mobile__width-inherit elementor-widget elementor-widget-jet-mega-menu" data-id="fc5b1eb" data-element_type="widget" data-widget_type="jet-mega-menu.default">
      <div className="elementor-widget-container">
        <div className="jet-mega-menu jet-mega-menu--layout-horizontal jet-mega-menu--sub-position-right jet-mega-menu--dropdown-layout-default jet-mega-menu--dropdown-position-right jet-mega-menu--animation-none jet-mega-menu--location-elementor jet-mega-menu--fill-svg-icons jet-mega-menu--inited">
          <nav className="jet-mega-menu-container" aria-label="Main nav">
            <ul className="jet-mega-menu-list">
              {nav.items.map((it) => (
                <li key={it._key} className={`menu-item menu-item-type-post_type menu-item-object-page menu-item-${it._key}`}>
                  <a {...linkProps(it.link, {...ctx, scope: ''})}>{it.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </div>
  )
}

function PortfolioGallery({doc}: {doc: PageDoc}) {
  return (
    <div className="post-gallery-masonry row popup-gallery">
      {(doc.gallery ?? []).map((img) => {
        const i = imageInfo(img)
        return (
          <div key={img._key} className="col-12 col-sm-6 col-md-4 popup-item">
            <a href={imageUrl(img)} data-lightbox={doc._id}>
              <img className="attachment-large size-large" src={imageUrl(img, 1024)} srcSet={imageSrcSet(img)} sizes="(max-width: 1024px) 100vw, 1024px" width={i?.width} height={i?.height} alt={img.alt ?? ''} loading="lazy" decoding="async" />
            </a>
          </div>
        )
      })}
    </div>
  )
}

/** Checked on the server per request: without the password none of the content reaches the browser. */
async function Locked({id, render}: {id: number; render: () => React.ReactNode}) {
  return (await isUnlocked(id)) ? render() : <PasswordForm id={id} />
}

export default async function Page({params}: Params) {
  const {path} = await params
  const res = await resolve(path)
  if (!res) notFound()
  const {doc, isHome} = res
  const {globals, ctx, popupSelectors} = await loadSite()
  const current = toPath(path)
  const scope = doc.wpId ?? doc._id

  let content
  if (doc._type === 'portfolio') {
    content = (
      <div className="container">
        <div id={`post-${scope}`} className={`post-${scope} pt-portfolio type-pt-portfolio status-publish hentry`}>
          <div className="site-content">
            <div className="heading-decor">
              <h1 className="h2">
                {doc.title}
                <PortfolioMenu id={(globals.settings as {portfolioMenu?: {_ref: string}} | null)?.portfolioMenu?._ref} ctx={ctx} />
              </h1>
            </div>
            <PortfolioGallery doc={doc} />
            {!!doc.sections?.length && <Sections sections={doc.sections} ctx={ctx} scopeId={scope} />}
          </div>
        </div>
      </div>
    )
  } else if (doc._type === 'portfolioCategory') {
    const grid = {_type: 'portfolioGrid', _key: 'archive', categories: [{_ref: doc._id}], layout: 'grid'} as Node
    content = (
      <div className="container">
        <div className="site-content">
          <div className="heading-decor">
            <h1 className="h2">{doc.title}</h1>
          </div>
          {BLOCKS.portfolioGrid.render(grid, {...ctx, scope: ''})}
        </div>
      </div>
    )
  } else if (doc.template === 'default') {
    content = (
      <div className="container">
        <article id={`post-${scope}`} className={`post-${scope} page type-page status-publish hentry`}>
          <div className="site-content">
            <div className="heading-decor">
              <h1 className="h2">{doc.title}</h1>
            </div>
            <Sections sections={doc.sections} ctx={ctx} scopeId={scope} />
          </div>
        </article>
      </div>
    )
  } else {
    content = <Sections sections={doc.sections} ctx={ctx} scopeId={scope} />
  }

  if (doc.wpId && PROTECTED_WP_IDS.has(doc.wpId)) {
    const inner = content
    content = (
      <Suspense fallback={null}>
        <Locked id={doc.wpId} render={() => inner} />
      </Suspense>
    )
  }

  return (
    <>
      <div id="all" className="site">
        <Preloader settings={globals.settings} />
        <SiteHeader header={globals.header} ctx={ctx} current={current} />
        <SidePanel header={globals.header} ctx={ctx} current={current} />
        <main className={`main-row${isHome ? ' home-main' : ''}`}>{content}</main>
        {!doc.hideFooter && <SiteFooter footer={globals.footer} ctx={ctx} />}
      </div>
      <Popups popups={globals.popups} ctx={ctx} />
      <SiteBehaviors popupSelectors={popupSelectors} />
      {isHome && <script dangerouslySetInnerHTML={{__html: "document.body.classList.add('home')"}} />}
    </>
  )
}

export type {PortfolioLite}
