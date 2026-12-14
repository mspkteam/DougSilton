/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import {hrefOf} from './link'
import {imageUrl} from './media'
import {Sections} from './Sections'
import type {Globals} from '@/sanity/fetch'
import type {LinkValue, Navigation, RenderCtx, SanityImage} from './types'

type Ctx = Omit<RenderCtx, 'scope'>
type HeaderDoc = {
  logoText?: string
  navigation?: {_ref: string}
  sidebarToggle?: boolean
  sidebarWord?: string
  sidebarLogo?: SanityImage
  sidebarMenuTitle?: string
  sidebarSocialTitle?: string
  sidebarSocials?: {_key: string; label?: string; url?: string; icon?: string}[]
  menuHoverStyle?: string
  submenuBorderColor?: string
}

function MenuItems({nav, ctx, current, spans = true}: {nav?: Navigation; ctx: Ctx; current: string; spans?: boolean}) {
  return (
    <>
      {(nav?.items ?? []).map((it) => {
        const href = hrefOf(it.link as LinkValue, {...ctx, scope: ''})
        const active = href === current
        return (
          <li key={it._key} className={`menu-item menu-item-${it._key}${active ? ' current-menu-item current_page_item' : ''}${it.children?.length ? ' menu-item-has-children' : ''}`}>
            <a href={href} aria-current={active ? 'page' : undefined} {...(it.link?.newTab ? {target: '_blank', rel: 'noopener'} : {})}>
              {spans ? <span>{it.label}</span> : it.label}
            </a>
            {!!it.children?.length && (
              <ul className="sub-menu">
                {it.children.map((c) => (
                  <li key={c._key} className="menu-item">
                    <a href={hrefOf(c.link as LinkValue, {...ctx, scope: ''})}>{spans ? <span>{c.label}</span> : c.label}</a>
                  </li>
                ))}
              </ul>
            )}
          </li>
        )
      })}
    </>
  )
}

export function Preloader({settings}: {settings: Globals['settings']}) {
  const p = settings?.preloader
  if (!p?.show) return null
  const words = p.words?.length ? p.words : []
  // the live theme repeats the dynamic words to 5 entries (count_5)
  const list = Array.from({length: 5}, (_, i) => words[i % Math.max(1, words.length)])
  return (
    <>
    {/* first page of a visit only: moving between pages must not show the loader again */}
    <script dangerouslySetInnerHTML={{__html: "try{if(sessionStorage.getItem('ds-seen'))document.documentElement.setAttribute('data-seen','1');sessionStorage.setItem('ds-seen','1')}catch(e){}"}} />
    <div className="preloader">
      <div className="preloader_content">
        <div className="preloader_content__container">
          <p className="preloader_content__container__text">{p.staticWord}</p>
          <ul className="preloader_content__container__list count_5">
            {list.map((w, i) => (
              <li key={i} className="preloader_content__container__list__item">
                {w}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
    </>
  )
}

export function SiteHeader({header, ctx, current}: {header: HeaderDoc | null; ctx: Ctx; current: string}) {
  const nav = header?.navigation ? ctx.navigations[header.navigation._ref] : undefined
  const hover = header?.menuHoverStyle ?? 'style4'
  const logo = (
    <div className="logo-block">
      <div className="logo">
        <Link href="/">
          <span>{header?.logoText}</span>
        </Link>
      </div>
    </div>
  )
  return (
    <>
      <header className="site-header header-1747 dark-header fixed-header">
        <div className="header-main-block">
          <div className="container-fluid">
            <div className="row">
              <div className="desktop-main-bar-left col-auto">
                {header?.sidebarToggle && <div className="side-bar-button multimedia-icon-list" role="button" aria-label="Open side panel"></div>}
                {logo}
              </div>
              <div className="desktop-main-bar-right col">
                {/* theme JS: `min` (smaller items) when the menu has more than 7 items */}
                <nav className={`navigation navigation-main visible_menu hover-${hover}${(nav?.items?.length ?? 0) > 7 ? ' min' : ''}`}>
                  <ul className="menu">
                    <MenuItems nav={nav} ctx={ctx} current={current} />
                  </ul>
                </nav>
                <div className="butter-button nav-button visible_menu hidden" data-type=".navigation-main" role="button" aria-label="Menu">
                  <div></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
      <div className="site-header mobile-type header-1747 dark-header fixed-header">
        <div className="header-main-block">
          <div className="container-fluid">
            <div className="row">
              <div className="mobile-main-bar-left col-auto">{logo}</div>
              <div className="mobile-main-bar-right col">
                <div className="butter-button nav-button visible_menu" data-type=".navigation-mobile" role="button" aria-label="Menu">
                  <div></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mobile-navigation-block header-1747 dark-header fixed-header">
        <nav className={`mobile-navigation navigation-mobile hover-${hover}`}>
          <ul className="menu container">
            <MenuItems nav={nav} ctx={ctx} current={current} />
          </ul>
        </nav>
      </div>
      <div className="header-space"></div>
      {header?.submenuBorderColor && <style dangerouslySetInnerHTML={{__html: `.site-header .navigation .sub-menu{border-color:${header.submenuBorderColor}}`}} />}
    </>
  )
}

const SOCIAL_SVG: Record<string, string> = {
  facebook: 'M12 2C6.5 2 2 6.5 2 12c0 5 3.7 9.1 8.4 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.3v7C18.3 21.1 22 17 22 12c0-5.5-4.5-10-10-10z',
  instagram: 'M12,4.622c2.403,0,2.688,0.009,3.637,0.052c0.877,0.04,1.354,0.187,1.671,0.31c0.42,0.163,0.72,0.358,1.035,0.673 c0.315,0.315,0.51,0.615,0.673,1.035c0.123,0.317,0.27,0.794,0.31,1.671c0.043,0.949,0.052,1.234,0.052,3.637 s-0.009,2.688-0.052,3.637c-0.04,0.877-0.187,1.354-0.31,1.671c-0.163,0.42-0.358,0.72-0.673,1.035 c-0.315,0.315-0.615,0.51-1.035,0.673c-0.317,0.123-0.794,0.27-1.671,0.31c-0.949,0.043-1.233,0.052-3.637,0.052 s-2.688-0.009-3.637-0.052c-0.877-0.04-1.354-0.187-1.671-0.31c-0.42-0.163-0.72-0.358-1.035-0.673 c-0.315-0.315-0.51-0.615-0.673-1.035c-0.123-0.317-0.27-0.794-0.31-1.671C4.631,14.688,4.622,14.403,4.622,12 s0.009-2.688,0.052-3.637c0.04-0.877,0.187-1.354,0.31-1.671c0.163-0.42,0.358-0.72,0.673-1.035 c0.315-0.315,0.615-0.51,1.035-0.673c0.317-0.123,0.794-0.27,1.671-0.31C9.312,4.631,9.597,4.622,12,4.622 M12,3 C9.556,3,9.249,3.01,8.289,3.054C7.331,3.098,6.677,3.25,6.105,3.472C5.513,3.702,5.011,4.01,4.511,4.511 c-0.5,0.5-0.808,1.002-1.038,1.594C3.25,6.677,3.098,7.331,3.054,8.289C3.01,9.249,3,9.556,3,12c0,2.444,0.01,2.751,0.054,3.711 c0.044,0.958,0.196,1.612,0.418,2.185c0.23,0.592,0.538,1.094,1.038,1.594c0.5,0.5,1.002,0.808,1.594,1.038 c0.572,0.222,1.227,0.375,2.185,0.418C9.249,20.99,9.556,21,12,21s2.751-0.01,3.711-0.054c0.958-0.044,1.612-0.196,2.185-0.418 c0.592-0.23,1.094-0.538,1.594-1.038c0.5-0.5,0.808-1.002,1.038-1.594c0.222-0.572,0.375-1.227,0.418-2.185 C20.99,14.751,21,14.444,21,12s-0.01-2.751-0.054-3.711c-0.044-0.958-0.196-1.612-0.418-2.185c-0.23-0.592-0.538-1.094-1.038-1.594 c-0.5-0.5-1.002-0.808-1.594-1.038c-0.572-0.222-1.227-0.375-2.185-0.418C14.751,3.01,14.444,3,12,3L12,3z M12,7.378 c-2.552,0-4.622,2.069-4.622,4.622S9.448,16.622,12,16.622s4.622-2.069,4.622-4.622S14.552,7.378,12,7.378z M12,15 c-1.657,0-3-1.343-3-3s1.343-3,3-3s3,1.343,3,3S13.657,15,12,15z M16.804,6.116c-0.596,0-1.08,0.484-1.08,1.08 s0.484,1.08,1.08,1.08c0.596,0,1.08-0.484,1.08-1.08S17.401,6.116,16.804,6.116z',
  youtube: 'M21.8,8.001c0,0-0.195-1.378-0.795-1.985c-0.76-0.797-1.613-0.801-2.004-0.847c-2.799-0.202-6.997-0.202-6.997-0.202 h-0.009c0,0-4.198,0-6.997,0.202C4.608,5.216,3.756,5.22,2.995,6.016C2.395,6.623,2.2,8.001,2.2,8.001S2,9.62,2,11.238v1.517 c0,1.618,0.2,3.237,0.2,3.237s0.195,1.378,0.795,1.985c0.761,0.797,1.76,0.771,2.205,0.855c1.6,0.153,6.8,0.201,6.8,0.201 s4.203-0.006,7.001-0.209c0.391-0.047,1.243-0.051,2.004-0.847c0.6-0.607,0.795-1.985,0.795-1.985s0.2-1.618,0.2-3.237v-1.517 C22,9.62,21.8,8.001,21.8,8.001z M9.935,14.594l-0.001-5.62l5.404,2.82L9.935,14.594z',
}

export function SidePanel({header, ctx, current}: {header: HeaderDoc | null; ctx: Ctx; current: string}) {
  if (!header?.sidebarToggle) return null
  const nav = header.navigation ? ctx.navigations[header.navigation._ref] : undefined
  return (
    <div className="side-bar-area main-row">
      <div className="close basic-ui-icon-cancel" role="button" aria-label="Close"></div>
      <div className="bg-word">{header.sidebarWord}</div>
      <div className="wrap">
        {header.sidebarLogo && (
          <div className="widget widget_block widget_media_image">
            <figure className="wp-block-image size-large is-resized">
              <Link href="/">
                <img src={imageUrl(header.sidebarLogo, 1024)} alt={header.sidebarLogo.alt ?? ''} style={{aspectRatio: 1, objectFit: 'cover', width: 164, height: 'auto'}} />
              </Link>
            </figure>
          </div>
        )}
        {header.sidebarMenuTitle && (
          <div className="widget widget_block">
            <div className="wp-block-group">
              <div className="wp-block-group__inner-container is-layout-flow wp-block-group-is-layout-flow">
                <h4 className="wp-block-heading">{header.sidebarMenuTitle}</h4>
              </div>
            </div>
          </div>
        )}
        <div className="widget widget_nav_menu">
          <div className="menu-menu-1-container">
            <ul className="menu" id="menu-menu-4">
              <MenuItems nav={nav} ctx={ctx} current={current} spans={false} />
            </ul>
          </div>
        </div>
        {header.sidebarSocialTitle && (
          <div className="widget widget_block">
            <div className="wp-block-group">
              <div className="wp-block-group__inner-container is-layout-flow wp-block-group-is-layout-flow">
                <h4 className="wp-block-heading">{header.sidebarSocialTitle}</h4>
              </div>
            </div>
          </div>
        )}
        {!!header.sidebarSocials?.length && (
          <div className="widget widget_block">
            <ul className="wp-block-social-links has-icon-color has-icon-background-color is-style-default is-layout-flex wp-block-social-links-is-layout-flex">
              {header.sidebarSocials.map((s) => (
                <li key={s._key} className={`wp-social-link wp-social-link-${s.icon} has-black-color has-white-background-color wp-block-social-link`} style={{color: '#000000', backgroundColor: '#ffffff'}}>
                  <a className="wp-block-social-link-anchor" href={s.url}>
                    <svg width="24" height="24" viewBox="0 0 24 24" version="1.1" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
                      <path d={SOCIAL_SVG[s.icon ?? ''] ?? ''}></path>
                    </svg>
                    <span className="wp-block-social-link-label screen-reader-text">{s.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

export function SiteFooter({footer, ctx}: {footer: Globals['footer']; ctx: Ctx}) {
  if (!footer) return null
  return (
    <footer className={`site-footer custom footer-${footer.wpId ?? 'site'}`}>
      <Sections sections={footer.sections} ctx={ctx} scopeId={footer.wpId ?? 'footer'} type="wp-post" />
      <div id="scroll-top" className="scroll-up-button basic-ui-icon-up-arrow" role="button" tabIndex={0} aria-label="Back to top"></div>
    </footer>
  )
}

export function Popups({popups, ctx}: {popups: Globals['popups']; ctx: Ctx}) {
  return (
    <>
      {popups.map((p) => {
        const id = p.wpId ?? p._id
        const doc = p as typeof p & {preventScrolling?: boolean; closeOnOverlayClick?: boolean}
        return (
          <div
            key={p._id}
            id={`jet-popup-${id}`}
            className="jet-popup jet-popup--front-mode jet-popup--hide-state jet-popup--animation-fade"
            role="dialog"
            aria-modal="true"
            aria-hidden="true"
            aria-label="Popup dialog"
            tabIndex={-1}
            data-prevent-scrolling={String(doc.preventScrolling !== false)}
            data-close-overlay={String(doc.closeOnOverlayClick !== false)}
          >
            <div className="jet-popup__inner">
              <div className="jet-popup__overlay" aria-hidden="true"></div>
              <div className="jet-popup__container">
                <div className="jet-popup__container-inner">
                  <div className="jet-popup__container-overlay" aria-hidden="true"></div>
                  <div className="jet-popup__container-content">
                    <Sections sections={p.sections} ctx={ctx} scopeId={id} type="jet-popup" />
                  </div>
                </div>
                <div className="jet-popup__close-button" role="button" aria-label="Close popup">
                  <svg className="svg-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12.2218 13.6066L20 21.3848L21.4142 19.9706L13.636 12.1924L21.3848 4.44366L19.9706 3.02945L12.2218 10.7782L4.44365 3L3.02944 4.41421L10.8076 12.1924L3 20L4.41421 21.4142Z" fill="currentColor" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </>
  )
}
