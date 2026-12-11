import type {ReactNode} from 'react'
import type {LinkValue, RenderCtx} from './types'

/** Resolve a Sanity link object to an href (page reference → its WordPress-style path + optional ?/# suffix). */
export function hrefOf(link: LinkValue | undefined, ctx: RenderCtx): string | undefined {
  if (!link) return undefined
  if (link.page?._ref) {
    const base = ctx.paths[link.page._ref]
    if (base) return base + (link.url ?? '')
  }
  return link.url || undefined
}

/** Popup trigger attribute (handled by the client SiteBehaviors script). */
export function popupAttr(link: LinkValue | undefined) {
  const ref = link?.popup?._ref
  if (!ref) return {}
  const id = ref.replace(/^wp-popup-/, '')
  return {'data-popup': id}
}

export function linkProps(link: LinkValue | undefined, ctx: RenderCtx) {
  const href = hrefOf(link, ctx) ?? (link?.popup ? '#' : undefined)
  return {
    href,
    ...(link?.newTab ? {target: '_blank', rel: 'noopener'} : {}),
    ...popupAttr(link),
  }
}

/** <a> when there is a link, otherwise the children as-is. */
export function MaybeLink({link, ctx, className, children}: {link?: LinkValue; ctx: RenderCtx; className?: string; children: ReactNode}) {
  const p = linkProps(link, ctx)
  if (!p.href) return <>{children}</>
  return (
    <a className={className} {...p}>
      {children}
    </a>
  )
}
