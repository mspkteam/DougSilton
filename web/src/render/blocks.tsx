/* eslint-disable @next/next/no-img-element -- Sanity CDN images keep their original pixels; srcset is set explicitly */
import {Fragment, type ReactNode} from 'react'
import {addTypography, CssBuilder} from './css'
import {linkProps, MaybeLink} from './link'
import {fileUrl, imageInfo, imageSrcSet, imageUrl} from './media'
import {RichText} from './RichText'
import type {LinkValue, Node, RenderCtx, Resp, SanityFile, SanityImage, Typo} from './types'
import {AlbumPlayer, BannerSlider, BookingForm, JetAudio, LazyVideo, PdfEmbed} from './client'

type BlockDef = {
  widget: (n: Node) => string
  classes?: (n: Node) => string[]
  css?: (css: CssBuilder, sel: string, n: Node, ctx: RenderCtx) => void
  render: (n: Node, ctx: RenderCtx) => ReactNode
}

const f = <T,>(n: Node, k: string) => n[k] as T | undefined
const BPS = ['desktop', 'tablet', 'mobile'] as const
const alignClasses = (prefix: string, a: Resp | undefined) =>
  a ? [a.desktop && `${prefix}-${a.desktop}`, a.tablet && `${prefix.replace('elementor-', 'elementor-tablet-')}-${a.tablet}`, a.mobile && `${prefix.replace('elementor-', 'elementor-mobile-')}-${a.mobile}`].filter(Boolean) as string[] : []

function Img({img, className, alt}: {img?: SanityImage; className?: string; alt?: string}) {
  const i = imageInfo(img)
  if (!i) return null
  return (
    <img
      className={className}
      src={imageUrl(img, 1024)}
      srcSet={imageSrcSet(img)}
      sizes={`(max-width: ${Math.min(i.width, 1024)}px) 100vw, ${Math.min(i.width, 1024)}px`}
      width={i.width}
      height={i.height}
      alt={alt ?? img?.alt ?? ''}
      loading="lazy"
      decoding="async"
    />
  )
}

/**
 * Elementor text settings (button labels, titles, list items) allow simple inline HTML.
 * Render only <br>, <strong>/<b> and <em>/<i>; everything else stays escaped text. Newlines → <br>.
 */
export function inlineHtml(text?: string): ReactNode {
  if (!text) return text
  const out: ReactNode[] = []
  let bold = false, ital = false, k = 0
  for (const part of text.split(/(<\/?(?:br|strong|b|em|i)\s*\/?>|\n)/i)) {
    const tag = part.match(/^<(\/?)(br|strong|b|em|i)\s*\/?>$/i)
    if (part === '\n' || (tag && tag[2].toLowerCase() === 'br')) out.push(<br key={k++} />)
    else if (tag) {
      const on = tag[1] !== '/'
      if (/^(strong|b)$/i.test(tag[2])) bold = on
      else ital = on
    } else if (part) {
      let node: ReactNode = part
      if (ital) node = <em key={`e${k}`}>{node}</em>
      if (bold) node = <strong key={`s${k}`}>{node}</strong>
      out.push(<Fragment key={k++}>{node}</Fragment>)
    }
  }
  return out
}

/** Novo heading `{text}` → <span>text</span>, newlines → <br> */
function novoHeading(text: string) {
  const parts = text.split(/(\{[^}]*\})/)
  return parts.map((p, i) => {
    const inner = p.startsWith('{') ? p.slice(1, -1) : p
    const lines = inner.split('\n').flatMap((l, j, arr) => (j < arr.length - 1 ? [l, <br key={`${i}-${j}`} />] : [l]))
    return p.startsWith('{') ? <span key={i}>{lines}</span> : <Fragment key={i}>{lines}</Fragment>
  })
}

const ICON_LIB_SUFFIX: Record<string, string> = {'multimedia-icon': ' multimedia', 'basic-ui': ''}
const Icon = ({name}: {name?: string}) => (name ? <i aria-hidden="true" className={name + (ICON_LIB_SUFFIX[name.split(' ')[0]] ?? '')} /> : null)

export const BLOCKS: Record<string, BlockDef> = {
  heading: {
    widget: (n) => (f(n, 'variant') === 'novo' ? 'yprm_heading' : 'heading'),
    css(css, sel, n) {
      const align = f<Resp>(n, 'align')
      if (f(n, 'variant') === 'novo') {
        addTypography(css, `${sel} .h`, f<Typo>(n, 'typography'), {color: f(n, 'color')})
        css.resp(`${sel} .h`, align, (v) => ({'text-align': v}))
        addTypography(css, `${sel} .heading-content`, f<Typo>(n, 'descriptionTypography'))
        css.resp(`${sel} .heading-content`, align, (v) => ({'text-align': v}))
        return
      }
      css.resp(sel, align, (v) => ({'text-align': v}))
      addTypography(css, `${sel} .elementor-heading-title`, f<Typo>(n, 'typography'), {color: f(n, 'color')})
      const hc = f<string>(n, 'hoverColor')
      if (hc) css.add('desktop', `${sel} .elementor-heading-title a:hover, ${sel} .elementor-heading-title a:focus`, {color: hc})
    },
    render(n, ctx) {
      const Tag = (f<string>(n, 'level') || 'h2') as 'h2'
      const text = f<string>(n, 'text') ?? ''
      if (f(n, 'variant') === 'novo') {
        const a = f<Resp>(n, 'align')?.desktop ?? 'left'
        const cls = ['heading-block', f(n, 'decor') === 'bottom-line' && 'with-line', f(n, 'decor') === 'dots' && 'with-dots', {left: 'tal', right: 'tar', center: 'tac'}[a]]
        return (
          <>
            <div className={cls.filter(Boolean).join(' ')}>
              <Tag className="h">{novoHeading(text)}</Tag>
            </div>
            {Array.isArray(n.description) && (
              <div className="heading-content">
                <RichText value={n.description} ctx={ctx} />
              </div>
            )}
          </>
        )
      }
      return (
        <Tag className="elementor-heading-title elementor-size-default">
          <MaybeLink link={f<LinkValue>(n, 'link')} ctx={ctx}>
            {inlineHtml(text)}
          </MaybeLink>
        </Tag>
      )
    },
  },

  textBlock: {
    widget: () => 'text-editor',
    css(css, sel, n) {
      addTypography(css, sel, f<Typo>(n, 'typography'), {color: f(n, 'color')})
      css.resp(sel, f<Resp>(n, 'align'), (v) => ({'text-align': v}))
    },
    render: (n, ctx) => <RichText value={n.content} ctx={ctx} inline={!!n.plain} />,
  },

  imageBlock: {
    widget: () => 'image',
    css(css, sel, n) {
      css.resp(sel, f<Resp>(n, 'align'), (v) => ({'text-align': v}))
      for (const bp of BPS)
        css.add(bp, `${sel} img`, {
          width: f<Resp>(n, 'width')?.[bp],
          height: f<Resp>(n, 'height')?.[bp],
          'object-fit': f<Resp>(n, 'objectFit')?.[bp],
          'object-position': f<Resp>(n, 'objectPosition')?.[bp] ?? (bp === 'desktop' && f<Resp>(n, 'objectFit')?.desktop ? 'center center' : undefined),
        })
    },
    render: (n, ctx) => (
      <MaybeLink link={f<LinkValue>(n, 'link')} ctx={ctx}>
        <Img img={f<SanityImage>(n, 'image')} />
      </MaybeLink>
    ),
  },

  video: {
    widget: () => 'video',
    css(css, sel, n) {
      const r = f<string>(n, 'aspectRatio') ?? '169'
      const ratio = {'169': '1.77777', '219': '2.33333', '43': '1.33333', '32': '1.5', '11': '1', '916': '0.5625'}[r]
      // Elementor writes the ratio for every video (no default in widget-video.css)
      css.add('desktop', `${sel} .elementor-wrapper`, {'--video-aspect-ratio': ratio ?? '1.77777'})
    },
    render: (n) => (
      <div className="elementor-wrapper elementor-open-inline">
        <LazyVideo url={f<string>(n, 'url') ?? ''} />
      </div>
    ),
  },

  button: {
    widget: (n) => (f(n, 'variant') === 'standard' ? 'button' : 'yprm_button'),
    classes: (n) => (f(n, 'variant') === 'standard' ? alignClasses('elementor-align', f<Resp>(n, 'align')) : []),
    css(css, sel, n) {
      if (f(n, 'variant') !== 'standard') {
        css.resp(`${sel} .button-container`, f<Resp>(n, 'align'), (v) => ({'text-align': v}))
        if (f(n, 'color')) css.add('desktop', `${sel} .button-elementor:not(:hover)`, {color: f(n, 'color')})
        if (f(n, 'hoverColor')) css.add('desktop', `${sel} .button-elementor:hover`, {color: f(n, 'hoverColor')})
        return
      }
      const t = f<Typo>(n, 'typography')
      for (const bp of BPS) {
        const ty = {fontFamily: t?.fontFamily, fontWeight: t?.fontWeight, textTransform: t?.textTransform, fontSize: t?.fontSize, lineHeight: t?.lineHeight, letterSpacing: t?.letterSpacing}
        css.add(bp, `${sel} .elementor-button`, {
          ...(bp === 'desktop' ? {'background-color': f(n, 'backgroundColor'), color: f(n, 'color'), fill: f(n, 'color')} : {}),
          ...Object.fromEntries(Object.entries({'font-family': bp === 'desktop' && ty.fontFamily ? `"${ty.fontFamily}", Sans-serif` : undefined, 'font-size': ty.fontSize?.[bp], 'font-weight': bp === 'desktop' ? ty.fontWeight : undefined, 'text-transform': bp === 'desktop' ? ty.textTransform : undefined, 'line-height': ty.lineHeight?.[bp]})),
          padding: f<Resp>(n, 'padding')?.[bp],
        })
      }
      if (f(n, 'iconPosition') === 'right') css.add('desktop', `${sel} .elementor-button-content-wrapper`, {'flex-direction': 'row-reverse'})
      if (f(n, 'hoverColor')) css.add('desktop', `${sel} .elementor-button:hover, ${sel} .elementor-button:focus`, {color: f(n, 'hoverColor')})
    },
    render(n, ctx) {
      const lp = linkProps(f<LinkValue>(n, 'link'), ctx)
      if (f(n, 'variant') !== 'standard') {
        return (
          <div className="button-container">
            <a className={`button-elementor button-${f(n, 'variant') === 'novo-style2' ? 'style2' : 'style1'}`} target="_self" {...lp}>
              <span>{inlineHtml(f<string>(n, 'label'))}</span>
            </a>
          </div>
        )
      }
      return (
        <div className="elementor-button-wrapper">
          <a className="elementor-button elementor-button-link elementor-size-sm" {...lp}>
            <span className="elementor-button-content-wrapper">
              {f(n, 'icon') ? (
                <span className="elementor-button-icon">
                  <Icon name={f<string>(n, 'icon')} />
                </span>
              ) : null}
              <span className="elementor-button-text">{inlineHtml(f<string>(n, 'label'))}</span>
            </span>
          </a>
        </div>
      )
    },
  },

  iconList: {
    widget: () => 'icon-list',
    classes: (n) => [
      ...(f(n, 'inline') ? ['elementor-icon-list--layout-inline'] : ['elementor-icon-list--layout-traditional']),
      ...alignClasses('elementor-align', f<Resp>(n, 'align')),
      'elementor-list-item-link-full_width',
    ],
    css(css, sel, n) {
      const inline = !!f(n, 'inline')
      const sb = f<Resp>(n, 'spaceBetween')
      for (const bp of BPS) {
        const v = sb?.[bp]
        if (!v) continue
        const half = `calc(${v}/2)`
        if (inline) {
          css.add(bp, `${sel} .elementor-icon-list-items.elementor-inline-items .elementor-icon-list-item`, {'margin-inline': half})
          css.add(bp, `${sel} .elementor-icon-list-items.elementor-inline-items`, {'margin-inline': `calc(-${v}/2)`})
          css.add(bp, `${sel} .elementor-icon-list-items.elementor-inline-items .elementor-icon-list-item:after`, {'inset-inline-end': `calc(-${v}/2)`})
        } else {
          css.add(bp, `${sel} .elementor-icon-list-items:not(.elementor-inline-items) .elementor-icon-list-item:not(:last-child)`, {'padding-block-end': half})
          css.add(bp, `${sel} .elementor-icon-list-items:not(.elementor-inline-items) .elementor-icon-list-item:not(:first-child)`, {'margin-block-start': half})
        }
      }
      const d = f<{show?: boolean; color?: string; weight?: string; height?: string}>(n, 'divider')
      if (d?.show) {
        css.add('desktop', `${sel} .elementor-icon-list-item:not(:last-child):after`, {content: '""', 'border-color': d.color, height: d.height})
        if (inline) {
          css.add('desktop', `${sel} .elementor-icon-list-items.elementor-inline-items .elementor-icon-list-item:not(:last-child):after`, {'border-inline-start-style': 'solid'})
          css.add('desktop', `${sel} .elementor-inline-items .elementor-icon-list-item:not(:last-child):after`, {'border-inline-start-width': d.weight})
        } else {
          css.add('desktop', `${sel} .elementor-icon-list-items:not(.elementor-inline-items) .elementor-icon-list-item:not(:last-child):after`, {'border-block-start-style': 'solid', 'border-block-start-width': d.weight})
        }
      }
      if (f(n, 'iconColor')) css.add('desktop', `${sel} .elementor-icon-list-icon i`, {color: f(n, 'iconColor'), transition: 'color 0.3s'})
      if (f(n, 'textColor')) css.add('desktop', `${sel} .elementor-icon-list-text`, {color: f(n, 'textColor'), transition: 'color 0.3s'})
      css.add('desktop', sel, {'--e-icon-list-icon-size': f(n, 'iconSize'), '--e-icon-list-icon-align': 'center', '--e-icon-list-icon-margin': '0 calc(var(--e-icon-list-icon-size, 1em) * 0.25) 0'})
      if (f(n, 'textIndent')) css.add('desktop', `${sel} .elementor-icon-list-icon`, {'padding-inline-end': f(n, 'textIndent')})
      addTypography(css, `${sel} .elementor-icon-list-item > .elementor-icon-list-text, ${sel} .elementor-icon-list-item > a`, f<Typo>(n, 'typography'))
    },
    render(n, ctx) {
      const inline = !!f(n, 'inline')
      const items = f<{_key: string; text?: string; icon?: string; link?: LinkValue}[]>(n, 'items') ?? []
      return (
        <ul className={`elementor-icon-list-items${inline ? ' elementor-inline-items' : ''}`}>
          {items.map((it) => {
            const inner = (
              <>
                {it.icon && (
                  <span className="elementor-icon-list-icon">
                    <Icon name={it.icon} />
                  </span>
                )}
                <span className="elementor-icon-list-text">{inlineHtml(it.text)}</span>
              </>
            )
            const lp = linkProps(it.link, ctx)
            return (
              <li key={it._key} className={`elementor-icon-list-item${inline ? ' elementor-inline-item' : ''}`}>
                {lp.href ? <a {...lp}>{inner}</a> : inner}
              </li>
            )
          })}
        </ul>
      )
    },
  },

  divider: {
    widget: () => 'divider',
    classes: () => ['elementor-widget-divider--view-line'],
    css(css, sel, n) {
      css.add('desktop', sel, {'--divider-border-style': 'solid', '--divider-color': f(n, 'color'), '--divider-border-width': f(n, 'weight')})
      const align = f<Resp>(n, 'align')
      for (const bp of BPS) {
        const a = align?.[bp]
        css.add(bp, `${sel} .elementor-divider-separator`, {
          width: f<Resp>(n, 'width')?.[bp],
          ...(a ? {margin: a === 'center' ? '0 auto' : a === 'left' ? '0 auto 0 0' : '0 0 0 auto', 'margin-center': a === 'center' ? '0' : undefined} : {}),
        })
        if (a) css.add(bp, `${sel} .elementor-divider`, {'text-align': a})
      }
      if (f(n, 'gap')) css.add('desktop', `${sel} .elementor-divider`, {'padding-block-start': f(n, 'gap'), 'padding-block-end': f(n, 'gap')})
    },
    render: () => (
      <div className="elementor-divider">
        <span className="elementor-divider-separator"></span>
      </div>
    ),
  },

  spacer: {
    widget: () => 'spacer',
    css: (css, sel, n) => css.resp(sel, f<Resp>(n, 'height'), (v) => ({'--spacer-size': v})),
    render: () => (
      <div className="elementor-spacer">
        <div className="elementor-spacer-inner"></div>
      </div>
    ),
  },

  gallery: {
    widget: () => 'image-gallery',
    classes: (n) => (f(n, 'spacing') ? ['gallery-spacing-custom'] : []),
    css(css, sel, n) {
      const s = f<string>(n, 'spacing')
      if (s) {
        css.add('desktop', `${sel} .gallery-item`, {padding: `0 ${s} ${s} 0`})
        css.add('desktop', `${sel} .gallery`, {margin: `0 -${s} -${s} 0`})
      }
    },
    render(n) {
      const cols = f<number>(n, 'columns') ?? 4
      const imgs = f<SanityImage[]>(n, 'images') ?? []
      return (
        <div className="elementor-image-gallery">
          <div className={`gallery gallery-columns-${cols} gallery-size-thumbnail`}>
            {imgs.map((im) => (
              <figure key={im._key} className="gallery-item">
                <div className="gallery-icon">
                  {f(n, 'lightbox') ? (
                    <a href={imageUrl(im)} data-lightbox="gallery">
                      <img src={imageUrl(im, 300)} alt={im.alt ?? ''} loading="lazy" decoding="async" className="attachment-thumbnail size-thumbnail" />
                    </a>
                  ) : (
                    <img src={imageUrl(im, 300)} alt={im.alt ?? ''} loading="lazy" decoding="async" className="attachment-thumbnail size-thumbnail" />
                  )}
                </div>
              </figure>
            ))}
          </div>
        </div>
      )
    },
  },

  portfolioGrid: {
    widget: () => 'yprm_portfolio',
    render(n, ctx) {
      const refs = (f<{_ref: string}[]>(n, 'projects') ?? []).map((r) => r._ref)
      const cats = (f<{_ref: string}[]>(n, 'categories') ?? []).map((r) => r._ref)
      let items = refs.length
        ? refs.map((r) => ctx.portfolios[r]).filter(Boolean)
        : Object.values(ctx.portfolios).filter((p) => p.categories?.some((c) => cats.includes(c._ref)))
      if (!refs.length) items = items.sort((a, b) => (a.wpId ?? 0) - (b.wpId ?? 0))
      const limit = f<number>(n, 'limit')
      if (limit) items = items.slice(0, limit)
      const type = f<string>(n, 'layout') ?? 'grid'
      const c = f<Resp>(n, 'columns') ?? {}
      const col = (bp: string, v?: string) => (v ? `col-${bp}-${12 / Number(v)}` : '')
      const colCls = ['col-12', col('sm', c.mobile ?? '1'), col('md', c.tablet ?? '2'), col('lg', c.desktop ?? '3'), col('xl', c.desktop ?? '3')].join(' ')
      // pt-addons get_filter_buttons_html(): grid/masonry only, on by default, union of the items' categories (>= 2)
      const filterCats: {id: number; title: string}[] = []
      if ((type === 'grid' || type === 'masonry') && f(n, 'showFilter') !== false) {
        for (const p of items) {
          const cs = (p.categories ?? []).map((cr) => ctx.categories[cr._ref]).filter(Boolean)
          cs.sort((a, b) => a.title.localeCompare(b.title))
          for (const c of cs) if (c.wpId && !filterCats.some((x) => x.id === c.wpId)) filterCats.push({id: c.wpId, title: c.title})
        }
      }
      return (
        <div className={`portfolio-block elementor-block${f(n, 'openAsPopup') !== false ? ' popup-gallery' : ''}`}>
          {filterCats.length > 1 && (
            <div className={`filter-buttons filter-button-group ${f<string>(n, 'filterAlign') ?? 'tal'}`}>
              <div className="wrap">
                <button className="button active" data-filter="*">
                  <span>All</span>
                </button>
                {filterCats.map((c) => (
                  <button key={c.id} className="button" data-filter={`.category-${c.id}`}>
                    <span>{c.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className={`portfolio-items elementor-block portfolio-type-${type} load-wrap portfolio_hover_type_1 row`}>
            {items.map((p) => {
              const href = p.externalLink ? linkProps(p.externalLink, ctx).href : ctx.paths[p._id]
              const catCls = (p.categories ?? []).map((cr) => `category-${ctx.categories[cr._ref]?.wpId ?? ''}`).join(' ')
              return (
                <article key={p._id} className={`${colCls} portfolio-item portfolio-${type}-item ${catCls} popup-item image-center`}>
                  <div className="wrap">
                    {type === 'masonry' ? (
                      <div className="a-img">{p.coverImage && <Img img={p.coverImage} alt={p.title} />}</div>
                    ) : (
                      <div className="a-img">
                        <div style={p.coverImage ? {backgroundImage: `url(${imageUrl(p.coverImage, 1024)})`} : undefined}></div>
                      </div>
                    )}
                    <div className="content">
                      <h5>{p.title}</h5>
                    </div>
                    <a className="link" href={href} target={f(n, 'newTab') ? '_blank' : '_self'} aria-label={p.title}></a>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      )
    },
  },

  audioPlayer: {
    widget: () => 'jet-audio',
    css(css, sel, n) {
      const c = f<Record<string, string>>(n, 'colors') ?? {}
      const size = f<string>(n, 'buttonSize')
      const rule = (x: string, props: Record<string, string | undefined>) => css.add('desktop', `${sel} .jet-audio ${x}`, props)
      rule('.mejs-playpause-button > button', {'background-color': c.buttonBackground})
      rule('.mejs-playpause-button > button:before', {'background-color': c.button, width: size, height: size})
      rule('.mejs-volume-button > button', {'background-color': c.button})
      rule('.mejs-volume-button > button:before', {width: size, height: size})
      rule('.mejs-time', {color: c.time})
      rule('.mejs-time-total', {'background-color': c.rail})
      // the original leaves the played part white on a white rail; use the button colour so progress is visible
      rule('.mejs-time-current', {'background-color': c.progress ?? (c.rail ? c.button : undefined)})
      rule('.mejs-horizontal-volume-current', {'background-color': c.volume})
      rule('.mejs-horizontal-volume-total', {'background-color': c.button})
      if (c.background) css.add('desktop', `${sel} > .elementor-widget-container`, {'background-color': c.background})
    },
    render: (n) => {
      const src = fileUrl(f<SanityFile>(n, 'file')) || f<string>(n, 'url')
      return src ? (
        <div className="elementor-jet-audio jet-elements">
          <JetAudio src={src} loop={!!f(n, 'loop')} />
        </div>
      ) : null
    },
  },

  iconBox: {
    widget: () => 'icon-box',
    classes: (n) => [`elementor-view-${f(n, 'view') ?? 'default'}`, 'elementor-shape-circle', 'elementor-position-block-start', 'elementor-mobile-position-block-start'],
    css(css, sel, n) {
      css.add('desktop', `${sel} .elementor-icon-box-wrapper`, {gap: '15px'}) // Elementor icon_space (15px on every live icon box)
      const view = f<string>(n, 'view') ?? 'default'
      const p = f<string>(n, 'primaryColor'), s = f<string>(n, 'secondaryColor'), h = f<string>(n, 'hoverColor')
      if (view === 'framed') {
        css.add('desktop', `${sel}.elementor-view-framed .elementor-icon`, {'background-color': s, fill: p, color: p, 'border-color': p})
        if (h) css.add('desktop', `${sel}.elementor-view-framed:has(:hover) .elementor-icon, ${sel}.elementor-view-framed:has(:focus) .elementor-icon`, {fill: h, color: h, 'border-color': h})
      } else if (view === 'stacked') {
        css.add('desktop', `${sel}.elementor-view-stacked .elementor-icon`, {'background-color': p, fill: s, color: s})
      } else {
        css.add('desktop', `${sel}.elementor-view-default .elementor-icon`, {fill: p, color: p, 'border-color': p})
      }
      css.add('desktop', `${sel} .elementor-icon`, {'font-size': f(n, 'iconSize'), 'border-width': f(n, 'borderWidth')})
      if (f(n, 'titleColor')) css.add('desktop', `${sel} .elementor-icon-box-title`, {color: f(n, 'titleColor')})
      addTypography(css, `${sel} .elementor-icon-box-title, ${sel} .elementor-icon-box-title a`, f<Typo>(n, 'titleTypography'))
    },
    render(n, ctx) {
      const lp = linkProps(f<LinkValue>(n, 'link'), ctx)
      return (
        <div className="elementor-icon-box-wrapper">
          <div className="elementor-icon-box-icon">
            {lp.href ? (
              <a className="elementor-icon elementor-animation-float" tabIndex={-1} aria-label={f<string>(n, 'title')} {...lp}>
                <Icon name={f<string>(n, 'icon')} />
              </a>
            ) : (
              <span className="elementor-icon elementor-animation-float">
                <Icon name={f<string>(n, 'icon')} />
              </span>
            )}
          </div>
          <div className="elementor-icon-box-content">
            <h3 className="elementor-icon-box-title">{lp.href ? <a {...lp}>{inlineHtml(f<string>(n, 'title'))}</a> : <span>{inlineHtml(f<string>(n, 'title'))}</span>}</h3>
            {f(n, 'text') ? <p className="elementor-icon-box-description">{f<string>(n, 'text')}</p> : null}
          </div>
        </div>
      )
    },
  },

  iconBoxGrid: {
    widget: () => 'yprm_icon_box',
    css(css, sel, n) {
      if (f(n, 'iconSize')) css.add('desktop', `${sel} .icon-box .icon`, {'font-size': f(n, 'iconSize')})
    },
    render(n, ctx) {
      const xs = f<Resp>(n, 'columns')?.mobile ?? '1'
      const items = f<{_key: string; icon?: string; title?: string; text?: unknown; link?: LinkValue}[]>(n, 'items') ?? []
      const style = f<string>(n, 'variant') ?? 'style1'
      return (
        <div className={`icon-box-block icon-box-${style}`}>
          <div className="row">
            {items.map((it) => (
              <div key={it._key} className={`col-${12 / Number(xs)}`}>
                <div className="icon-box">
                  <div className="icon">
                    <Icon name={it.icon} />
                  </div>
                  <div className="ct">
                    {it.title && <div className="title">{it.title}</div>}
                    <div className="desc">
                      <RichText value={it.text} ctx={ctx} inline />
                    </div>
                  </div>
                  {it.link && <a {...linkProps(it.link, ctx)} aria-label={it.title ?? undefined}></a>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    },
  },

  banner: {
    widget: () => 'yprm_banner',
    css(css, sel, n) {
      type Slide = {_key: string; textColor?: string; subTextColor?: string; buttonColor?: string; buttonHoverColor?: string}
      for (const s of f<Slide[]>(n, 'slides') ?? []) {
        const r = `${sel} .elementor-repeater-item-${s._key}`
        css.add('desktop', `${r} .cell .h`, {color: s.textColor})
        css.add('desktop', `${r} .cell .sub-h, ${r} .cell .sub-heading`, {color: s.subTextColor})
        css.add('desktop', `${r} .button-style1, ${r} .button-style2`, {color: s.buttonColor})
        css.add('desktop', `${r} .button-style1:hover, ${r} .button-style2:hover`, {color: s.buttonHoverColor})
      }
      addTypography(css, `${sel} .banner-about .text-p`, f<Typo>(n, 'aboutHeadingTypography'))
    },
    render: (n, ctx) => <BannerSlider node={n} paths={ctx.paths} />,
  },

  musicAlbum: {
    widget: () => 'yprm_music_album_item',
    css(css, sel, n) {
      addTypography(css, `${sel} .album-name`, f<Typo>(n, 'albumTypography'))
      addTypography(css, `${sel} .album-playlist .jp-playlist .jp-playlist-item`, f<Typo>(n, 'listTypography'))
    },
    render(n, ctx) {
      const a = ctx.albums[f<{_ref: string}>(n, 'album')?._ref ?? '']
      if (!a) return null
      const tracks = (a.tracks ?? []).map((t) => ({key: t._key, title: t.title ?? '', duration: t.duration, src: fileUrl(t.file) || t.url || ''}))
      return <AlbumPlayer title={a.title} tracks={tracks} allowDownload={!!a.allowDownload} />
    },
  },

  bookingForm: {
    widget: () => 'jet-form-builder-form',
    css(css, sel, n) {
      // style settings of the original JetFormBuilder widget (post-2399.css, element 71d5647)
      css.add('desktop', `${sel} .jet-form-builder-row`, {'margin-bottom': '0px'})
      css.add('desktop', `${sel} .jet-form-builder__label`, {margin: '0px 0px 10px 0px', 'text-align': 'left'})
      css.add('desktop', `${sel} .jet-form-builder__field:not(.checkradio-field):not(.range-field):not(.jet-form-builder-repeater):not(.wysiwyg-field):not([role="switch"])`, {padding: '15px 15px 15px 15px', 'border-style': 'solid', 'border-width': '1px 1px 1px 1px'})
      css.add('desktop', `${sel} .jet-form-builder__field.textarea-field`, {height: '150px', 'min-height': '150px'})
      css.add('desktop', `${sel} .jet-form-builder input`, {'color-scheme': 'normal'})
      css.add('desktop', `${sel} .jet-form-builder__submit`, {'justify-content': 'center'})
      css.add('desktop', `${sel} .jet-form-builder-message--success, ${sel} .jet-form-builder-message--error`, {'text-align': 'center'})
      css.add('desktop', `${sel} .jet-form-builder__action-button`, {'background-color': f(n, 'buttonColor'), color: '#FFFFFF', transition: 'all 0.3s', padding: '18px 40px 18px 40px'})
      css.add('desktop', `${sel} .jet-form-builder__action-button:hover`, {'background-color': f(n, 'buttonHoverColor'), color: '#FFFFFF'})
      css.resp(`${sel} .jet-form-builder__submit-wrap`, f<Resp>(n, 'align'), (v) => ({'justify-content': v, 'align-items': v}))
    },
    render: () => <BookingForm />,
  },

  menu: {
    widget: () => 'jet-mega-menu',
    css(css, sel, n) {
      addTypography(css, `${sel} .jet-mega-menu-item__link--top-level`, f<Typo>(n, 'typography'))
      css.resp(`${sel} .jet-mega-menu.jet-mega-menu--layout-horizontal .jet-mega-menu-list`, f<Resp>(n, 'align'), (v) => ({'justify-content': v === 'center' ? 'center' : v === 'right' ? 'flex-end' : 'flex-start'}))
    },
    render(n, ctx) {
      const nav = ctx.navigations[f<{_ref: string}>(n, 'navigation')?._ref ?? '']
      if (!nav) return null
      return (
        <div className="jet-mega-menu jet-mega-menu--layout-horizontal jet-mega-menu--sub-position-right jet-mega-menu--dropdown-layout-default jet-mega-menu--dropdown-position-right jet-mega-menu--animation-none jet-mega-menu--location-elementor jet-mega-menu--fill-svg-icons jet-mega-menu--inited">
          <nav className="jet-mega-menu-container" aria-label="Main nav">
            <ul className="jet-mega-menu-list">
              {(nav.items ?? []).map((it) => (
                <li key={it._key} className="jet-mega-menu-item jet-mega-menu-item--default jet-mega-menu-item--top-level menu-item">
                  <div className="jet-mega-menu-item__inner">
                    <a className="jet-mega-menu-item__link jet-mega-menu-item__link--top-level" {...linkProps(it.link, ctx)}>
                      <div className="jet-mega-menu-item__title">
                        <div className="jet-mega-menu-item__label">{it.label}</div>
                      </div>
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )
    },
  },

  htmlEmbed: {
    widget: () => 'html',
    render(n) {
      // Only allow-listed iframes reach Sanity (migration); re-check here and render the iframe attributes only.
      const code = f<string>(n, 'code') ?? ''
      const m = code.match(/<iframe([^>]*)>/i)
      if (!m) return null
      const attr = (a: string) => m[1].match(new RegExp(`\\s${a}="([^"]*)"`, 'i'))?.[1]
      const src = attr('src') ?? ''
      if (!/^https:\/\/(calendar\.google\.com|www\.google\.com\/maps|www\.youtube\.com|player\.vimeo\.com)\//.test(src.replace(/&amp;/g, '&'))) return null
      return <iframe src={src.replace(/&amp;/g, '&')} width={attr('width')} height={attr('height')} style={{border: 0}} loading="lazy" title="Embedded content" />
    },
  },

  pdfEmbed: {
    widget: () => 'html',
    render: (n) => {
      const src = fileUrl(f<SanityFile>(n, 'file'))
      return src ? <PdfEmbed src={src} width={f<string>(n, 'width') ?? '100%'} height={f<string>(n, 'height') ?? '900px'} /> : null
    },
  },
}
