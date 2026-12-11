import {getGlobals, getRoutes} from '@/sanity/fetch'
import type {RenderCtx} from './types'

/** Everything the renderer needs besides the document itself (cached Sanity reads). */
export async function loadSite() {
  const [routes, g] = await Promise.all([getRoutes(), getGlobals()])
  const byId = <T extends {_id: string}>(xs: T[]) => Object.fromEntries(xs.map((x) => [x._id, x]))
  const ctx: Omit<RenderCtx, 'scope'> = {
    paths: routes.byId,
    navigations: byId(g.navigations),
    portfolios: byId(g.portfolios),
    categories: byId(g.categories),
    albums: byId(g.albums),
  }
  const popupSelectors = Object.fromEntries(
    g.popups.map((p) => [String(p.wpId ?? p._id), (p as {triggerSelector?: string}).triggerSelector ?? '']),
  )
  return {routes, globals: g, ctx, popupSelectors}
}
