'use client'
/* eslint-disable @next/next/no-img-element */
import {useActionState, useEffect, useRef, useState} from 'react'
import {submitEnquiry, type EnquiryState} from '@/app/actions'
import {imageUrl} from './media'
import type {LinkValue, Node, SanityImage} from './types'

/* ---------------------------------------------------------------- video (Elementor video widget) */
function embedUrl(url: string) {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?controls=1&rel=0&playsinline=0&modestbranding=0&autoplay=0&enablejsapi=1&origin=`
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vm) return `https://player.vimeo.com/video/${vm[1]}#t=`
  return url
}

export function LazyVideo({url}: {url: string}) {
  return (
    <iframe
      className="elementor-video"
      src={embedUrl(url)}
      title="Video"
      loading="lazy"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      style={{width: '100%', height: '100%', border: 0}}
    />
  )
}

/* ---------------------------------------------------------------- Novo banner (yprm_banner) */
type Slide = {_key: string; image?: SanityImage; heading?: string; subheading?: string; text?: string; link?: LinkValue; linkLabel?: string; headingLevel?: string; verticalAlign?: string; textAlign?: string; linkStyle?: string}

function href(l: LinkValue | undefined, paths: Record<string, string>) {
  if (!l) return undefined
  if (l.page?._ref && paths[l.page._ref]) return paths[l.page._ref] + (l.url ?? '')
  return l.url
}

export function BannerSlider({node, paths}: {node: Node; paths: Record<string, string>}) {
  const slides = (node.slides as Slide[] | undefined) ?? []
  const about = node.about as {label?: string; image?: SanityImage; subheading?: string; heading?: string; text?: string; linkLabel?: string; link?: LinkValue} | undefined
  const cats = (node.categories as {_key: string; label?: string; link?: LinkValue}[] | undefined) ?? []
  const socials = (node.socials as {_key: string; icon?: string; url?: string}[] | undefined) ?? []
  const [i, setI] = useState(0)
  const [panel, setPanel] = useState<'about' | 'category' | null>(null)
  const hover = useRef(false)
  useEffect(() => {
    if (slides.length < 2) return
    const t = setInterval(() => !hover.current && setI((x) => (x + 1) % slides.length), 3000 + 2300)
    return () => clearInterval(t)
  }, [slides.length])
  // theme JS sizes the banner to the viewport below the header
  const area = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const fit = () => {
      const space = document.querySelector<HTMLElement>('.header-space')?.offsetHeight ?? 0
      if (area.current) area.current.style.height = `${window.innerHeight - space}px`
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  const dots = (node.dotsPosition as string) || 'right-bottom'
  const pos = dots === 'right' ? 'right-bottom' : dots
  return (
    <div ref={area} className={`banner-wrapper banner-area${node.externalIndent ? ' external-indent' : ''}`} style={{['--transition-speed' as string]: '2300ms'}}>
      {socials.length > 0 && (
        <div className="banner-social-buttons">
          <div className="links">
            {socials.map((s) => (
              <a key={s._key} className="item" href={s.url} target="_blank" rel="noopener">
                <i className={s.icon} />
                <span>{s.icon?.split('fa-').pop()}</span>
              </a>
            ))}
          </div>
        </div>
      )}
      {cats.length > 0 && (
        <div className={`banner-categories vertical-align-bottom text-align-left${panel === 'category' ? ' active' : ''}`}>
          {cats.map((c) => (
            <div className="item" key={c._key}>
              <a href={href(c.link, paths) ?? ''} target="_blank" rel="nofollow">
                <span>
                  <span className="num"></span>
                  <span className="h">{c.label}</span>
                </span>
              </a>
            </div>
          ))}
        </div>
      )}
      {about && (
        <div className={`banner-about content${panel === 'about' ? ' active' : ''}`}>
          <div className="row">
            <div className="image col-12 col-md-6" style={about.image ? {backgroundImage: `url(${imageUrl(about.image, 1536)})`} : undefined}></div>
            <div className="text col-12 col-md-6">
              <div className="wrap">
                <div className="cell">
                  <div className="image" style={about.image ? {backgroundImage: `url(${imageUrl(about.image, 1024)})`} : undefined}></div>
                  {about.subheading && <div className="sub-h">{about.subheading}</div>}
                  {about.heading && (
                    <div className="heading-decor">
                      <h3>{about.heading}</h3>
                    </div>
                  )}
                  {about.text && (
                    <div className="text-p">
                      {about.text.split('\n').flatMap((l, k, a) => (k < a.length - 1 ? [l, <br key={k} />] : [l]))}
                    </div>
                  )}
                  {about.linkLabel && (
                    <a href={href(about.link, paths)} className="button-style2">
                      {about.linkLabel}
                    </a>
                  )}
                </div>
              </div>
              <div className="bg-word">{about.label}</div>
            </div>
          </div>
        </div>
      )}
      {(about || cats.length > 0) && (
        <div className="banner-right-buttons widget-elementor">
          <div className="cell">
            {cats.length > 0 && (
              <div className={`button category${panel === 'category' ? ' active' : ''}`} onClick={() => setPanel(panel === 'category' ? null : 'category')}>
                <span className="h">{(node.categoriesLabel as string) ?? ''}</span>
                <span className="close">
                  <i className="basic-ui-icon-cancel"></i> Close
                </span>
              </div>
            )}
            {about && (
              <div className={`button about${panel === 'about' ? ' active' : ''}`} onClick={() => setPanel(panel === 'about' ? null : 'about')}>
                <span className="h">{about.label}</span>
                <span className="close">
                  <i className="basic-ui-icon-cancel"></i> Close
                </span>
              </div>
            )}
          </div>
        </div>
      )}
      <div className={`banner banner-items arrows-${pos} pagination-${pos}`} onMouseEnter={() => (hover.current = true)} onMouseLeave={() => (hover.current = false)}>
        <div className="swiper" style={{height: '100%'}}>
          <div className="swiper-wrapper" style={{position: 'relative', height: '100%'}}>
            {slides.map((s, k) => {
              const H = (s.headingLevel || 'h2') as 'h2'
              return (
                <div
                  key={s._key}
                  className={`item swiper-slide item-banner elementor-repeater-item-${s._key} ${s.textAlign ?? 'tal'} inherit${k === i ? ' swiper-slide-active' : ''}`}
                  style={{position: 'absolute', inset: 0, opacity: k === i ? 1 : 0, transition: 'opacity 2300ms', zIndex: k === i ? 1 : 0}}
                  aria-hidden={k !== i}
                >
                  <div className="bg-image" style={s.image ? {backgroundImage: `url(${imageUrl(s.image, 2048)})`} : undefined}></div>
                  <div className="bg-overlay"> </div>
                  <div className="container">
                    <div className={`cell ${s.verticalAlign ?? 'middle'}`}>
                      {s.subheading && <div className="sub-h">{s.subheading}</div>}
                      <div className="heading">
                        <H className="h">{s.heading ?? ' '}</H>
                      </div>
                      {s.text && <div className="text">{s.text}</div>}
                      {s.linkLabel && (
                        <a href={href(s.link, paths)} className={`button-${s.linkStyle ?? 'style1'}`}>
                          {s.linkLabel}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        {slides.length > 1 && (
          <>
            <div className="owl-nav">
              <div className="owl-prev basic-ui-icon-left-arrow" onClick={() => setI((i - 1 + slides.length) % slides.length)}></div>
              <div className="owl-next basic-ui-icon-right-arrow" onClick={() => setI((i + 1) % slides.length)}></div>
            </div>
            <div className="owl-dots">
              {slides.map((s, k) => (
                <div key={s._key} className={`owl-dot${k === i ? ' active' : ''}`} onClick={() => setI(k)}>
                  <span>{String(k + 1).padStart(2, '0')}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- Novo music album (jPlayer replacement) */
const fmt = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '')

export function AlbumPlayer({title, tracks, allowDownload}: {title: string; tracks: {key: string; title: string; duration?: string; src: string}[]; allowDownload: boolean}) {
  const audio = useRef<HTMLAudioElement>(null)
  const [cur, setCur] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [dur, setDur] = useState(0)
  const [vol, setVol] = useState(0.8)
  const [muted, setMuted] = useState(false)
  const play = (k = cur) => {
    const a = audio.current
    if (!a) return
    if (k !== cur || !a.src) {
      setCur(k)
      a.src = tracks[k].src
    }
    void a.play()
  }
  useEffect(() => {
    if (audio.current) audio.current.volume = muted ? 0 : vol
  }, [vol, muted])
  return (
    <div className="jp_container_album">
      <audio
        ref={audio}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onEnded={() => cur + 1 < tracks.length && play(cur + 1)}
      />
      <div className={`jp-audio album-area row${playing ? ' jp-state-playing' : ''}`} role="application">
        <div className="col-xs-12">
          <div className="album-playlist">
            <div className="top">
              <div className="top-playbutton jp-play" onClick={() => (playing ? audio.current?.pause() : play())}>
                <div className="pb-bg"></div>
                <i className={playing ? 'music-and-multimedia-pause-button' : 'music-and-multimedia-play-button'}></i>
              </div>
              <div className="top-text">
                <div className="album-name">{title}</div>
                <div className="track-name">{tracks[cur]?.title}</div>
                <div className="track-buttons">
                  <button className="jp-previous music-and-multimedia-backward-button" aria-label="Previous" onClick={() => play(Math.max(0, cur - 1))}></button>
                  <button className={`jp-play ${playing ? 'music-and-multimedia-pause-button' : 'music-and-multimedia-play-button'}`} aria-label="Play" onClick={() => (playing ? audio.current?.pause() : play())}></button>
                  <button className="jp-next music-and-multimedia-fast-forward-button" aria-label="Next" onClick={() => play(Math.min(tracks.length - 1, cur + 1))}></button>
                </div>
                <div className="bottom">
                  <div className="time">
                    <div className="jp-current-time">{fmt(time)}</div>
                    <div className="separate">/</div>
                    <div className="jp-duration">{fmt(dur)}</div>
                  </div>
                  <div className="volume">
                    <button className="jp-mute music-and-multimedia-speaker-with-waves" aria-label="Mute" onClick={() => setMuted(!muted)}></button>
                    <div className="jp-volume-bar" onClick={(e) => setVol(Math.min(1, Math.max(0, (e.clientX - e.currentTarget.getBoundingClientRect().left) / e.currentTarget.offsetWidth)))}>
                      <div className="jp-volume-bar-value" style={{width: `${(muted ? 0 : vol) * 100}%`}}></div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="jp-progress">
                <div
                  className="jp-seek-bar"
                  style={{width: '100%'}}
                  onClick={(e) => {
                    if (audio.current && dur) audio.current.currentTime = ((e.clientX - e.currentTarget.getBoundingClientRect().left) / e.currentTarget.offsetWidth) * dur
                  }}
                >
                  <div className="jp-play-bar" style={{width: dur ? `${(time / dur) * 100}%` : 0}}></div>
                </div>
              </div>
            </div>
            <div className="jp-playlist">
              <ul>
                {tracks.map((t, k) => (
                  <li key={t.key} className={k === cur ? 'jp-playlist-current' : undefined}>
                    <div>
                      <a href="#" className={`jp-playlist-item${k === cur ? ' jp-playlist-current' : ''}`} tabIndex={0} onClick={(e) => (e.preventDefault(), play(k))}>
                        {t.title}
                        {t.duration && <span className="jp-artist">{t.duration}</span>}
                      </a>
                      {allowDownload && t.src && (
                        <a className="jp-playlist-item-free" href={t.src} download tabIndex={-1}>
                          <i className="music-and-multimedia-download"></i>
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- Booking form (JetFormBuilder form 3880) */
const SERVICES: Record<string, {name: string; label: string; options: string[]}> = {
  Dance: {name: 'dance_booking_options', label: 'Dance Booking Options', options: ['Private Coaching', 'Workshop Weekend', 'Intensive Weekend', 'Convention Staff', 'Oregon Retreat', 'Residency - Bring Doug to your Community', 'Other']},
  Photography: {name: 'photography', label: 'Photography', options: ['Booking Inquiry: In Studio Portraits', 'Booking Inquiry: On site Photography', 'Prints Purchase Inquiry', 'Travel Lecture', 'Other']},
  Videography: {name: 'videography_and_audio', label: 'Videography & Audio', options: ['Booking Inquiry: In Studio Instructional Shooting', 'Booking Inquiry: On Site Shooting', 'Collaboration Request', 'Green Room Recordings', 'Other']},
  Other: {name: 'others', label: 'Other', options: ['Commercial Booking Request', 'Directing Request', 'Collaboration Inquiry', 'Other']},
}
const SERVICE_LABEL: Record<string, string> = {Dance: 'Dance', Photography: 'Photography', Videography: 'Videography & Audio Production', Other: 'Other'}

export function BookingForm() {
  const [state, action, pending] = useActionState<EnquiryState, FormData>(submitEnquiry, {status: 'idle'})
  const [service, setService] = useState('Select a Service')
  const [preset, setPreset] = useState<Record<string, string>>({})
  // ?service_type=Photography&photography=Prints+Purchase+Inquiry (used by "Buy a print" links)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const st = q.get('service_type')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time prefill from the URL
    if (st && SERVICES[st]) setService(st)
    setPreset(Object.fromEntries(q.entries()))
  }, [])
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (state.status === 'success') form.current?.reset()
  }, [state])
  const row = (cls: string, children: React.ReactNode, label?: string) => (
    <div className={`jet-form-builder-row ${cls}`}>
      {label && (
        <div className="jet-form-builder__label">
          <div className="jet-form-builder__label-text">{label}</div>
        </div>
      )}
      <div className="jet-form-builder__field-wrap">{children}</div>
    </div>
  )
  return (
    <form ref={form} action={action} className="jet-form-builder layout-column submit-type-ajax" noValidate={false}>
      {row('field-type-text-field', <input className="jet-form-builder__field text-field" name="name" placeholder="Name" required type="text" autoComplete="name" />)}
      {row('field-type-text-field', <input className="jet-form-builder__field text-field" name="email" placeholder="Email" required type="email" autoComplete="email" />)}
      {row('field-type-text-field', <input className="jet-form-builder__field text-field" name="phone" placeholder="Phone" required type="tel" autoComplete="tel" />)}
      {row(
        'field-type-select-field wp-block-jet-forms-select-field',
        <select className="jet-form-builder__field select-field" name="service_type" required value={service} onChange={(e) => setService(e.target.value)}>
          <option value="Select a Service" disabled>
            Select a Service
          </option>
          {Object.keys(SERVICES).map((k) => (
            <option key={k} value={k}>
              {SERVICE_LABEL[k]}
            </option>
          ))}
        </select>,
      )}
      {SERVICES[service] &&
        row(
          'field-type-select-field wp-block-jet-forms-select-field',
          <select key={service} className="jet-form-builder__field select-field" name="service_option" defaultValue={preset[SERVICES[service].name]}>
            {SERVICES[service].options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>,
          SERVICES[service].label,
        )}
      {row('field-type-textarea-field', <textarea className="jet-form-builder__field textarea-field" name="message" placeholder="Send Doug a Message"></textarea>)}
      {/* honeypot (the original form used JetFormBuilder's honeypot) */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{position: 'absolute', left: '-9999px'}} />
      <div className="jet-form-builder__action-button-wrapper jet-form-builder__submit-wrap" data-type="submit">
        <button className="jet-form-builder__action-button jet-form-builder__submit submit-type-ajax" type="submit" disabled={pending}>
          Submit
        </button>
      </div>
      <div className="jet-form-builder-messages-wrap" aria-live="polite">
        {state.status === 'success' && <div className="jet-form-builder-message jet-form-builder-message--success">Form successfully submitted.</div>}
        {state.status === 'error' && <div className="jet-form-builder-message jet-form-builder-message--error">{state.message}</div>}
      </div>
    </form>
  )
}

/* ---------------------------------------------------------------- site-wide behaviour (replaces theme jQuery) */
export function SiteBehaviors({popupSelectors}: {popupSelectors: Record<string, string>}) {
  const [lightbox, setLightbox] = useState<{items: string[]; index: number} | null>(null)
  useEffect(() => {
    // preloader fade-out
    const pre = document.querySelector<HTMLElement>('.preloader')
    if (pre) {
      const hide = () => {
        pre.style.transition = 'opacity .6s'
        pre.style.opacity = '0'
        setTimeout(() => (pre.style.display = 'none'), 600)
      }
      if (document.readyState === 'complete') setTimeout(hide, 300)
      else window.addEventListener('load', () => setTimeout(hide, 300), {once: true})
      setTimeout(hide, 4000)
    }
    const openPopup = (id: string) => {
      const p = document.getElementById(`jet-popup-${id}`)
      if (!p) return
      p.classList.remove('jet-popup--hide-state')
      p.classList.add('jet-popup--show-state')
      p.setAttribute('aria-hidden', 'false')
      if (p.dataset.preventScrolling === 'true') document.body.classList.add('jet-popup-prevent-scroll')
    }
    const closePopups = () => {
      document.querySelectorAll('.jet-popup--show-state').forEach((p) => {
        p.classList.remove('jet-popup--show-state')
        p.classList.add('jet-popup--hide-state')
        p.setAttribute('aria-hidden', 'true')
      })
      document.body.classList.remove('jet-popup-prevent-scroll')
    }
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      // side panel
      if (t.closest('.side-bar-button')) return document.querySelector('.side-bar-area')?.classList.add('active')
      if (t.closest('.side-bar-area .close')) return document.querySelector('.side-bar-area')?.classList.remove('active')
      // mobile navigation
      const butter = t.closest('.site-header.mobile-type .butter-button, .site-header .butter-button')
      if (butter) {
        butter.classList.toggle('active')
        document.querySelector('.mobile-navigation-block')?.classList.toggle('active')
        return
      }
      // popups: explicit attachment or the popup's trigger selector
      const direct = t.closest<HTMLElement>('[data-popup]')
      if (direct) {
        e.preventDefault()
        return openPopup(direct.dataset.popup as string)
      }
      for (const [id, sel] of Object.entries(popupSelectors)) {
        if (sel && t.closest(sel)) {
          e.preventDefault()
          return openPopup(id)
        }
      }
      if (t.closest('.jet-popup__close-button') || (t.classList.contains('jet-popup__overlay') && t.closest('[data-close-overlay="true"]'))) return closePopups()
      // lightbox for galleries
      const a = t.closest<HTMLAnchorElement>('a[data-lightbox]')
      if (a) {
        e.preventDefault()
        const group = Array.from(document.querySelectorAll<HTMLAnchorElement>(`a[data-lightbox="${a.dataset.lightbox}"]`)).map((x) => x.href)
        setLightbox({items: group, index: group.indexOf(a.href)})
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePopups()
        setLightbox(null)
        document.querySelector('.side-bar-area')?.classList.remove('active')
      }
    }
    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('click', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [popupSelectors])

  if (!lightbox) return null
  const n = lightbox.items.length
  const go = (d: number) => setLightbox({...lightbox, index: (lightbox.index + d + n) % n})
  return (
    <div className="yprm-popup-block lightbox-open" role="dialog" aria-modal="true" style={{position: 'fixed', inset: 0, zIndex: 100000, background: 'rgba(0,0,0,.92)', display: 'flex', alignItems: 'center', justifyContent: 'center'}} onClick={(e) => e.target === e.currentTarget && setLightbox(null)}>
      <img src={lightbox.items[lightbox.index]} alt="" style={{maxWidth: '92vw', maxHeight: '88vh', objectFit: 'contain'}} />
      <div className="close basic-ui-icon-cancel" role="button" aria-label="Close" onClick={() => setLightbox(null)} style={{position: 'absolute', top: 20, right: 24, color: '#fff', fontSize: 22, cursor: 'pointer'}}></div>
      {n > 1 && (
        <>
          <div className="prev basic-ui-icon-left-arrow" role="button" aria-label="Previous" onClick={() => go(-1)} style={{position: 'absolute', left: 24, color: '#fff', fontSize: 26, cursor: 'pointer'}}></div>
          <div className="next basic-ui-icon-right-arrow" role="button" aria-label="Next" onClick={() => go(1)} style={{position: 'absolute', right: 24, color: '#fff', fontSize: 26, cursor: 'pointer'}}></div>
          <div style={{position: 'absolute', bottom: 20, color: '#fff', fontSize: 13}}>
            {lightbox.index + 1} / {n}
          </div>
        </>
      )}
    </div>
  )
}
