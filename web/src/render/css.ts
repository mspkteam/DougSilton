/**
 * Generates the per-element CSS that Elementor used to write into post-<id>.css, from the values stored in
 * Sanity. Selectors and custom properties mirror Elementor's output so the bundled original stylesheets
 * (public/legacy/site.css) apply unchanged. Reference: data/cache/assets/.../elementor/css/post-*.css
 */
import type {BoxStyle, LayoutBoxNode, Node, Resp, Typo} from './types'
import {imageUrl} from './media'

type Bp = 'desktop' | 'widthDesktop' | 'widthTablet' | 'tablet' | 'mobile'
const MEDIA: Record<Bp, string | null> = {
  desktop: null,
  widthDesktop: '@media(min-width:768px)',
  widthTablet: '@media(max-width:1024px) and (min-width:768px)',
  tablet: '@media(max-width:1024px)',
  mobile: '@media(max-width:767px)',
}
const BPS = ['desktop', 'tablet', 'mobile'] as const

export class CssBuilder {
  private rules: Record<Bp, string[]> = {desktop: [], widthDesktop: [], widthTablet: [], tablet: [], mobile: []}

  add(bp: Bp, selector: string, decls: Record<string, string | undefined | null>) {
    const body = Object.entries(decls)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${k}:${v};`)
      .join('')
    if (body) this.rules[bp].push(`${selector}{${body}}`)
  }

  /** Same declarations per breakpoint from a responsive value. */
  resp(selector: string, value: Resp | undefined, fn: (v: string) => Record<string, string | undefined>) {
    if (!value) return
    for (const bp of BPS) if (value[bp]) this.add(bp, selector, fn(value[bp] as string))
  }

  toString() {
    return (Object.keys(MEDIA) as Bp[])
      .map((bp) => {
        const r = this.rules[bp].join('')
        if (!r) return ''
        return MEDIA[bp] ? `${MEDIA[bp]}{${r}}` : r
      })
      .join('')
  }
}

const sides = ['top', 'right', 'bottom', 'left'] as const
const split4 = (v: string) => {
  const p = v.trim().split(/\s+/)
  return [p[0], p[1] ?? p[0], p[2] ?? p[0], p[3] ?? p[1] ?? p[0]]
}

export function typographyDecls(t: Typo | undefined, bp: (typeof BPS)[number]) {
  if (!t) return {}
  const d: Record<string, string | undefined> = {}
  if (bp === 'desktop') {
    if (t.fontFamily) d['font-family'] = `"${t.fontFamily}", Sans-serif`
    if (t.fontWeight) d['font-weight'] = t.fontWeight
    if (t.textTransform) d['text-transform'] = t.textTransform
  }
  d['font-size'] = t.fontSize?.[bp]
  d['line-height'] = t.lineHeight?.[bp]
  d['letter-spacing'] = t.letterSpacing?.[bp]
  return d
}

export function addTypography(css: CssBuilder, selector: string, t: Typo | undefined, extra: Record<string, string | undefined> = {}) {
  for (const bp of BPS) css.add(bp, selector, {...typographyDecls(t, bp), ...(bp === 'desktop' ? extra : {})})
}

function containerWidgetVars(dir: string, hasAlign: boolean) {
  return dir.startsWith('row')
    ? {'--container-widget-width': 'initial', '--container-widget-height': '100%', '--container-widget-flex-grow': '1', '--container-widget-align-self': 'stretch'}
    : {
        '--container-widget-width': hasAlign ? 'calc( ( 1 - var( --container-widget-flex-grow ) ) * 100% )' : '100%',
        '--container-widget-height': 'initial',
        '--container-widget-flex-grow': '0',
        '--container-widget-align-self': 'initial',
      }
}

export function containerCss(css: CssBuilder, sel: string, n: LayoutBoxNode) {
  for (const bp of BPS) {
    const dir = n.direction?.[bp]
    const d: Record<string, string | undefined> = {}
    if (bp === 'desktop') {
      d['--display'] = 'flex'
      if (n.boxedWidth) d['--content-width'] = n.boxedWidth
      if (n.overflow) d['--overflow'] = n.overflow
    }
    if (dir) {
      d['--flex-direction'] = dir
      Object.assign(d, containerWidgetVars(dir, !!n.alignItems?.[bp]))
    }
    d['--justify-content'] = n.justify?.[bp]
    d['--align-items'] = n.alignItems?.[bp]
    const gap = n.gap?.[bp]
    if (gap) {
      const [r, c] = gap.split(/\s+/)
      Object.assign(d, {'--gap': `${r} ${c ?? r}`, '--row-gap': r, '--column-gap': c ?? r})
    }
    d['--flex-wrap'] = n.wrap?.[bp]
    d['--min-height'] = n.minHeight?.[bp]
    const m = n.box?.margin?.[bp]
    if (m) split4(m).forEach((v, i) => (d[`--margin-${sides[i]}`] = v))
    const p = n.box?.padding?.[bp]
    if (p) split4(p).forEach((v, i) => (d[`--padding-${sides[i]}`] = v))
    if (bp === 'desktop' && n.border) {
      const [w, style, ...color] = n.border.split(/\s+/)
      Object.assign(d, {
        'border-style': style, '--border-style': style, 'border-width': `${w} ${w} ${w} ${w}`,
        '--border-top-width': w, '--border-right-width': w, '--border-bottom-width': w, '--border-left-width': w,
        'border-color': color.join(' '), '--border-color': color.join(' '),
      })
    }
    if (bp === 'desktop' && n.shadow) d['box-shadow'] = n.shadow
    css.add(bp, sel, d)
    if (n.box?.alignSelf?.[bp]) css.add(bp, `${sel}.e-con`, {'--align-self': n.box.alignSelf[bp]})
  }
  // width: Elementor writes desktop width only above mobile, so mobile falls back to 100%
  const w = n.box?.width
  if (w?.desktop) css.add('widthDesktop', sel, {'--width': w.desktop})
  if (w?.tablet) css.add('widthTablet', sel, {'--width': w.tablet})
  if (w?.mobile) css.add('mobile', sel, {'--width': w.mobile})

  const bg = n.background
  if (bg) {
    const bsel = `${sel}:not(.elementor-motion-effects-element-type-background)`
    for (const bp of BPS) {
      css.add(bp, bsel, {
        'background-color': bp === 'desktop' ? bg.color : undefined,
        'background-image': bp === 'desktop' && bg.image?.asset ? `url("${imageUrl(bg.image)}")` : undefined,
        'background-position': bg.position?.[bp],
        'background-repeat': bp === 'desktop' ? bg.repeat : undefined,
        'background-size': bg.size?.[bp],
      })
    }
  }
}

/** Margin/padding/width shared by every widget. */
export function widgetBoxCss(css: CssBuilder, sel: string, box: BoxStyle | undefined) {
  if (!box) return
  for (const bp of BPS) {
    css.add(bp, `${sel} > .elementor-widget-container`, {margin: box.margin?.[bp], padding: box.padding?.[bp]})
    const w = box.width?.[bp]
    if (w === 'inherit') css.add(bp, sel, {width: '100%', 'max-width': '100%'})
    else if (w && /\d/.test(w)) css.add(bp, sel, {'--container-widget-width': w, '--container-widget-flex-grow': '0', width: 'var( --container-widget-width, ' + w + ' )', 'max-width': w})
    if (box.alignSelf?.[bp]) css.add(bp, `${sel}.elementor-element`, {'--align-self': box.alignSelf[bp]})
  }
}

/** Elementor element classes common to all widgets/containers (visibility + width mode). */
export function elementClasses(n: Node) {
  const c: string[] = []
  const b = n.box
  const w = b?.width
  if (n._type !== 'layoutBox' && w) {
    if (w.desktop && !/\d/.test(w.desktop)) c.push(`elementor-widget__width-${w.desktop}`)
    if (w.tablet && !/\d/.test(w.tablet)) c.push(`elementor-widget-tablet__width-${w.tablet}`)
    if (w.mobile && !/\d/.test(w.mobile)) c.push(`elementor-widget-mobile__width-${w.mobile}`)
    if (w.desktop && /\d/.test(w.desktop)) c.push('elementor-widget__width-initial')
  }
  if (b?.hideOnDesktop) c.push('elementor-hidden-desktop')
  if (b?.hideOnTablet) c.push('elementor-hidden-tablet')
  if (b?.hideOnMobile) c.push('elementor-hidden-mobile')
  if (b?.cssClass) c.push(...b.cssClass.split(/\s+/).map((x) => x.replace(/^\./, '')))
  return c
}
