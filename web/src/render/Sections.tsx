import type {ReactNode} from 'react'
import {BLOCKS} from './blocks'
import {containerCss, CssBuilder, elementClasses, widgetBoxCss} from './css'
import {linkProps} from './link'
import type {LayoutBoxNode, Node, RenderCtx} from './types'

function renderNode(n: Node, ctx: RenderCtx, css: CssBuilder, depth: number): ReactNode {
  const sel = `${ctx.scope} .elementor-element.elementor-element-${n._key}`
  const common = elementClasses(n)
  const id = n.box?.anchorId && n.box.anchorId !== '0' ? n.box.anchorId : undefined

  if (n._type === 'layoutBox') {
    const box = n as LayoutBoxNode
    containerCss(css, sel, box)
    const full = box.contentWidth === 'full'
    const cls = ['elementor-element', `elementor-element-${n._key}`, ...(full ? ['e-con-full'] : []), 'e-flex', ...(full ? [] : ['e-con-boxed']), 'e-con', depth === 0 ? 'e-parent' : 'e-child', ...common].join(' ')
    const kids = (box.children ?? []).map((c) => renderNode(c, ctx, css, depth + 1))
    const inner = full ? kids : <div className="e-con-inner">{kids}</div>
    const lp = box.link ? linkProps(box.link, ctx) : null
    return lp?.href ? (
      <a key={n._key} id={id} className={cls} data-id={n._key} data-element_type="container" {...lp}>
        {inner}
      </a>
    ) : (
      <div key={n._key} id={id} className={cls} data-id={n._key} data-element_type="container">
        {inner}
      </div>
    )
  }

  const def = BLOCKS[n._type]
  if (!def) return null
  const widget = def.widget(n)
  def.css?.(css, sel, n, ctx)
  widgetBoxCss(css, sel, n.box)
  const cls = ['elementor-element', `elementor-element-${n._key}`, ...(def.classes?.(n) ?? []), ...common, 'elementor-widget', `elementor-widget-${widget}`].join(' ')
  return (
    <div key={n._key} id={id} className={cls} data-id={n._key} data-element_type="widget" data-widget_type={`${widget}.default`}>
      <div className="elementor-widget-container">{def.render(n, ctx)}</div>
    </div>
  )
}

/**
 * Renders an Elementor-compatible tree (`<div class="elementor elementor-<id>">`) plus its generated CSS.
 * `scopeId` is the WordPress post id when migrated (keeps the original selector specificity).
 */
export function Sections({sections, ctx, scopeId, type = 'wp-page'}: {sections?: Node[]; ctx: Omit<RenderCtx, 'scope'>; scopeId: string | number; type?: string}) {
  const css = new CssBuilder()
  const full: RenderCtx = {...ctx, scope: `.elementor-${scopeId}`}
  const body = (sections ?? []).map((s) => renderNode(s, full, css, 0))
  return (
    <div className={`elementor elementor-${scopeId}`} data-elementor-id={scopeId} data-elementor-type={type}>
      {body}
      {/* generated after the tree is walked; placed in-flow so it follows the bundled legacy stylesheet */}
      <style dangerouslySetInnerHTML={{__html: css.toString()}} />
    </div>
  )
}
