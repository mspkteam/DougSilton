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
  const calendarUrl = node.calendarEmbedUrl as string | undefined
  const socials = (node.socials as {_key: string; icon?: string; url?: string}[] | undefined) ?? []
  // theme swiper: slides move sideways in 300ms, autoplay every 3s
  const [{i, last, dir}, setPos] = useState({i: 0, last: -1, dir: 1})
  const go = (to: number, d: number) => setPos((p) => (to === p.i ? p : {i: to, last: p.i, dir: d}))
  const [panel, setPanel] = useState<'about' | 'category' | null>(null)
  const hover = useRef(false)
  useEffect(() => {
    if (slides.length < 2) return
    const n = slides.length
    const t = setInterval(() => !hover.current && setPos((p) => ({i: (p.i + 1) % n, last: p.i, dir: 1})), 3000 + 300)
    return () => clearInterval(t)
  }, [slides.length, i])
  // theme JS sizes the banner to the viewport below the header
  const area = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // scripts.js: `.banner` = viewport - header space - 70px (external indent leaves room for the slide counter);
    // slide cells, calendar/about panels and the right-hand buttons take the banner's height
    const fit = () => {
      const wrap = area.current
      const banner = wrap?.querySelector<HTMLElement>('.banner')
      if (!wrap || !banner) return
      const space = document.querySelector<HTMLElement>('.header-space:not(.hide)')?.offsetHeight ?? 0
      const coef = wrap.classList.contains('external-indent') && !wrap.classList.contains('with-carousel-nav') ? 70 : 0
      const h = window.innerHeight - space - coef
      const set = (sel: string, v: number, root: ParentNode = wrap) => root.querySelectorAll<HTMLElement>(sel).forEach((e) => (e.style.height = `${v}px`))
      banner.style.height = `${h}px`
      set('.cell', h, banner)
      set('.banner-categories .item', h)
      set('.banner-about .cell', h - 20)
      set('.banner-about .image', h)
      set('.banner-about .text', h)
      set('.banner-right-buttons .cell', h)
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
          {cats.map((c, k) =>
            k === 0 && calendarUrl ? (
              // WPCode snippet 5016: the first calendar item is replaced by the public Google Calendar
              <div className="item" key={c._key}>
                <iframe src={calendarUrl} title="Calendar" loading="lazy" style={{width: '100%', height: '100%', border: 'none'}} />
              </div>
            ) : (
            <div className="item" key={c._key}>
              <a href={href(c.link, paths) ?? ''} target="_blank" rel="nofollow">
                <span>
                  <span className="num"></span>
                  <span className="h">{c.label}</span>
                </span>
              </a>
            </div>
            ),
          )}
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
                  style={{
                    position: 'absolute',
                    inset: 0,
                    transform: k === i ? 'none' : `translateX(${100 * (k === last ? -dir : 1)}%)`,
                    animation: last < 0 || (k !== i && k !== last) ? 'none' : `${k === i ? 'ds-slide-in' : 'ds-slide-out'} 300ms ease`,
                    ['--ds-from' as string]: `${100 * dir}%`,
                  }}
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
              <div className="owl-prev basic-ui-icon-left-arrow" onClick={() => go((i - 1 + slides.length) % slides.length, -1)}></div>
              <div className="owl-next basic-ui-icon-right-arrow" onClick={() => go((i + 1) % slides.length, 1)}></div>
            </div>
            {/* swiper pagination markup as on live; the theme CSS numbers the dots */}
            <div className="owl-dots swiper-pagination-clickable swiper-pagination-bullets swiper-pagination-horizontal">
              {slides.map((s, k) => (
                <span key={s._key} className={`owl-dot${k === i ? ' active' : ''}`} tabIndex={0} aria-current={k === i ? 'true' : undefined} onClick={() => go(k, k > i ? 1 : -1)}></span>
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

/**
 * PDF viewer. Desktop: the browser's own viewer in an iframe (as on live). Phones/tablets cannot scroll or scale a PDF
 * inside an iframe (iOS shows page 1 only, Android nothing), so there the pages are drawn with pdf.js at full width.
 * Loads only when its popup opens or it scrolls into view.
 */
export function PdfEmbed({src, width, height}: {src: string; width: string; height: string}) {
  const box = useRef<HTMLDivElement>(null)
  const pages = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<'idle' | 'native' | 'loading' | 'ready' | 'failed'>('idle')
  useEffect(() => {
    const el = box.current
    if (!el) return
    let stop = false
    const draw = async () => {
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
      pdfjs.GlobalWorkerOptions.workerPort ??= new Worker(new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url), {type: 'module'})
      // Sanity's CDN blocks cross-origin fetches: next.config rewrites /api/pdf/* to it
      const doc = await pdfjs.getDocument({url: `/api/pdf/${src.split('/').pop()}`}).promise
      for (let n = 1; n <= doc.numPages && !stop; n++) {
        const page = await doc.getPage(n)
        const base = page.getViewport({scale: 1})
        const cssW = pages.current?.clientWidth || 320
        const viewport = page.getViewport({scale: (cssW * Math.min(3, Math.max(2, window.devicePixelRatio || 1))) / base.width})
        const canvas = document.createElement('canvas')
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        canvas.setAttribute('role', 'img')
        canvas.setAttribute('aria-label', `Page ${n} of ${doc.numPages}`)
        await page.render({canvas, viewport}).promise
        if (stop) return
        pages.current?.append(canvas)
        setMode('ready')
      }
    }
    const start = () => {
      const small = window.matchMedia('(max-width: 767px), (hover: none) and (pointer: coarse)').matches
      if (!small && navigator.pdfViewerEnabled !== false) return setMode('native')
      setMode('loading')
      draw().catch(() => !stop && setMode('failed'))
    }
    const popup = el.closest('.jet-popup')
    let io: IntersectionObserver | undefined
    if (popup) popup.addEventListener('popup-open', start, {once: true})
    else {
      io = new IntersectionObserver((en) => {
        if (!en.some((x) => x.isIntersecting)) return
        io?.disconnect()
        start()
      }, {rootMargin: '300px'})
      io.observe(el)
    }
    return () => {
      stop = true
      io?.disconnect()
      popup?.removeEventListener('popup-open', start)
    }
  }, [src])
  return (
    <div ref={box} className={`pdf-embed pdf-embed--${mode}`} style={mode === 'idle' || mode === 'native' ? {minHeight: height} : undefined}>
      {mode === 'native' && <iframe src={src} width={width} height={height} title="PDF document" />}
      {mode === 'loading' && <p className="pdf-embed__note" role="status">Loading…</p>}
      {mode === 'failed' && <p className="pdf-embed__note">This document could not be shown here.</p>}
      <div ref={pages} className="pdf-embed__pages"></div>
      {mode !== 'idle' && mode !== 'native' && (
        <a className="pdf-embed__open" href={src} target="_blank" rel="noopener">Open PDF</a>
      )}
    </div>
  )
}

/**
 * jet-audio widget. The plugin hides the native <audio> and its JS (MediaElement.js) draws these controls;
 * same markup here so the original CSS styles them.
 */
export function JetAudio({src, loop}: {src: string; loop: boolean}) {
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [dur, setDur] = useState(0)
  const [vol, setVol] = useState(0.8)
  const [muted, setMuted] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const a = audio.current
    if (!a) return
    a.volume = vol
    a.muted = muted
    if (a.readyState > 0) setDur(a.duration) // metadata may arrive before hydration
  }, [vol, muted])
  const toggle = () => {
    const a = audio.current
    if (!a) return
    if (!a.paused) return a.pause()
    a.play().then(() => setFailed(false), (e: Error) => e.name !== 'AbortError' && setFailed(true))
  }
  const seek = (t: number) => {
    if (audio.current && dur) audio.current.currentTime = Math.min(dur, Math.max(0, t))
  }
  const at = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
  }
  return (
    <div className="jet-audio">
      <audio ref={audio} className="jet-audio-player" preload="metadata" loop={loop} src={src}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} onError={() => setFailed(true)} />
      <div className="mejs-container mejs-audio" role="application" aria-label="Audio player">
        <div className="mejs-controls">
          <div className={`mejs-button mejs-playpause-button ${playing ? 'mejs-pause' : 'mejs-play'}`}>
            <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}></button>
          </div>
          <div className="mejs-time mejs-currenttime-container" role="timer">
            <span className="mejs-currenttime">{fmt(time)}</span>
          </div>
          <div className="mejs-time-rail">
            <span className="mejs-time-total mejs-time-slider" role="slider" tabIndex={0} aria-label="Seek" aria-valuemin={0} aria-valuemax={Math.round(dur)} aria-valuenow={Math.round(time)}
              onClick={(e) => seek(at(e) * dur)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                  e.preventDefault()
                  seek(time + (e.key === 'ArrowRight' ? 5 : -5))
                }
              }}>
              <span className="mejs-time-current" style={{width: dur ? `${(time / dur) * 100}%` : 0}}></span>
            </span>
          </div>
          <div className="mejs-time mejs-duration-container">
            <span className="mejs-duration">{fmt(dur)}</span>
          </div>
          <div className={`mejs-button mejs-volume-button ${muted ? 'mejs-unmute' : 'mejs-mute'}`}>
            <button type="button" aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => setMuted(!muted)}></button>
          </div>
          <div className="mejs-horizontal-volume-slider" role="slider" tabIndex={0} aria-label="Volume" aria-valuemin={0} aria-valuemax={100} aria-valuenow={muted ? 0 : Math.round(vol * 100)}
            onClick={(e) => {
              setMuted(false)
              setVol(at(e))
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault()
                setVol(Math.min(1, Math.max(0, vol + (e.key === 'ArrowRight' ? 0.1 : -0.1))))
              }
            }}>
            <div className="mejs-horizontal-volume-total">
              <div className="mejs-horizontal-volume-current" style={{width: `${(muted ? 0 : vol) * 100}%`}}></div>
            </div>
          </div>
        </div>
      </div>
      {failed && <a href={src} target="_blank" rel="noopener">This track could not be played here. Open the audio file</a>}
    </div>
  )
}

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

const HCAPTCHA_KEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY
type HCaptcha = {render: (el: HTMLElement, o: {sitekey: string}) => string; reset: (id?: string) => void}

/** hCaptcha checkbox (as on the original form). Shown once the owner's site key is configured. */
function Captcha({state}: {state: EnquiryState}) {
  const box = useRef<HTMLDivElement>(null)
  const id = useRef<string | null>(null)
  const api = () => (window as unknown as {hcaptcha?: HCaptcha}).hcaptcha
  useEffect(() => {
    const draw = () => {
      if (box.current && id.current === null && HCAPTCHA_KEY) id.current = api()?.render(box.current, {sitekey: HCAPTCHA_KEY}) ?? null
    }
    if (api()) return draw()
    const s = document.createElement('script')
    s.src = 'https://js.hcaptcha.com/1/api.js?render=explicit'
    s.async = true
    s.onload = draw
    document.head.append(s)
  }, [])
  useEffect(() => {
    if (state.status !== 'idle' && id.current !== null) api()?.reset(id.current) // a token works once
  }, [state])
  return <div ref={box} className="jet-form-builder-row captcha-token-container"></div>
}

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
      {/* original form: Name / Email / Phone in a WordPress columns block (third column 25%) */}
      <div className="wp-block-columns is-layout-flex wp-container-core-columns-is-layout-8f761849 wp-block-columns-is-layout-flex" style={{flexWrap: 'nowrap'}}>
        <div className="wp-block-column is-layout-flow wp-block-column-is-layout-flow">
          {row('field-type-text-field', <input className="jet-form-builder__field text-field" name="name" placeholder="Name" required type="text" autoComplete="name" />)}
        </div>
        <div className="wp-block-column is-layout-flow wp-block-column-is-layout-flow">
          {row('field-type-text-field', <input className="jet-form-builder__field text-field" name="email" placeholder="Email" required type="email" autoComplete="email" />)}
        </div>
        <div className="wp-block-column is-layout-flow wp-block-column-is-layout-flow" style={{flexBasis: '25%'}}>
          {row('field-type-text-field', <input className="jet-form-builder__field text-field" name="phone" placeholder="Phone" required type="tel" autoComplete="tel" />)}
        </div>
      </div>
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
      {HCAPTCHA_KEY && <Captcha state={state} />}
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
    // theme JS: main fills the viewport so the footer sits at the bottom of short pages
    const fitMain = () => {
      // scripts.js resize handler: desktop menu only above 1198px, burger below; body flag at <= 768px
      const nav = document.querySelector('header.site-header .navigation')
      const btn = document.querySelector('header.site-header .nav-button')
      const wide = window.innerWidth > 1198
      nav?.classList.toggle('visible_menu', wide)
      btn?.classList.toggle('hidden', wide)
      if (wide) btn?.classList.remove('active')
      document.body.classList.toggle('is-mobile-body', window.innerWidth <= 768)
      const main = document.querySelector<HTMLElement>('main.main-row')
      if (!main) return
      const space = document.querySelector<HTMLElement>('.header-space')?.offsetHeight ?? 0
      const footer = document.querySelector<HTMLElement>('.site-footer')?.offsetHeight ?? 0
      main.style.minHeight = `${Math.max(0, window.innerHeight - space - footer)}px`
    }
    fitMain()
    // WPCode snippet 8562: gallery hover caption = the image's alt text
    document.querySelectorAll('.popup-item').forEach((item) => {
      const img = item.querySelector('img'), a = item.querySelector('a')
      if (img && a) a.setAttribute('data-alt', img.getAttribute('alt') || '')
    })
    // scripts.js "Portfolio items & filtering": isotope masonry on every grid/masonry/scattered portfolio.
    // Items become absolutely positioned; the column width is the first item's width (the col-* classes
    // set no width, so on live a tile spans the whole row). Reproduced without the isotope library.
    const layoutPortfolios = () => {
      document.querySelectorAll<HTMLElement>('.portfolio-type-grid, .portfolio-type-masonry, .portfolio-type-scattered, .post-gallery-masonry').forEach((wrap) => {
        const all = Array.from(wrap.children).filter((e): e is HTMLElement => e.matches('article, .popup-item'))
        wrap.style.position = 'relative'
        for (const el of all) Object.assign(el.style, {position: 'absolute', left: '0px', top: '0px'})
        const items = all.filter((el) => el.style.display !== 'none')
        if (!items.length) return void (wrap.style.height = '0px')
        const sizes = items.map((el) => {
          const cs = getComputedStyle(el) // isotope uses outer sizes (margins included)
          return [el.offsetWidth + parseFloat(cs.marginLeft) + parseFloat(cs.marginRight), el.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom)]
        })
        const colW = sizes[0][0] || 1
        const cols = Math.max(1, Math.floor((wrap.clientWidth + 1) / colW))
        const heights = new Array<number>(cols).fill(0)
        items.forEach((el, i) => {
          const span = Math.min(cols, Math.max(1, Math.round(sizes[i][0] / colW)))
          let best = 0, bestTop = Infinity
          for (let c = 0; c + span <= cols; c++) {
            const top = Math.max(...heights.slice(c, c + span))
            if (top < bestTop) [best, bestTop] = [c, top]
          }
          el.style.left = `${best * colW}px`
          el.style.top = `${bestTop}px`
          for (let c = best; c < best + span; c++) heights[c] = bestTop + sizes[i][1]
        })
        wrap.style.height = `${Math.max(...heights)}px`
      })
    }
    layoutPortfolios()
    document.querySelectorAll<HTMLImageElement>('.portfolio-items img, .post-gallery-masonry img').forEach((img) => {
      if (!img.complete) img.addEventListener('load', layoutPortfolios, {once: true})
    })
    // scripts.js "Fixed header": `fixed` once the page is scrolled (theme CSS then paints the header white)
    const fixHeader = () =>
      document.querySelectorAll('.site-header:not(.without-fixed)').forEach((h) => h.classList.toggle('fixed', window.scrollY > 0))
    fixHeader()
    window.addEventListener('scroll', fixHeader, {passive: true})
    const onResize = () => {
      fixHeader()
      fitMain()
      layoutPortfolios()
    }
    // only one player at a time
    const onPlay = (e: Event) => document.querySelectorAll('audio').forEach((a) => a !== e.target && a.pause())
    document.addEventListener('play', onPlay, true)
    window.addEventListener('resize', onResize)
    window.addEventListener('load', onResize, {once: true})
    const openPopup = (id: string) => {
      const p = document.getElementById(`jet-popup-${id}`)
      if (!p) return
      p.classList.remove('jet-popup--hide-state')
      p.classList.add('jet-popup--show-state')
      p.setAttribute('aria-hidden', 'false')
      // jet-popup JS fades the overlay and container in (they are opacity:0 in the plugin CSS)
      p.querySelectorAll<HTMLElement>('.jet-popup__overlay, .jet-popup__container').forEach((el) => {
        el.style.transition = 'opacity .4s ease'
        void el.offsetWidth // commit opacity:0 first so the fade runs (no rAF: paused in background tabs)
        el.style.opacity = '1'
      })
      if (p.dataset.preventScrolling === 'true') document.body.classList.add('jet-popup-prevent-scroll')
      p.dispatchEvent(new Event('popup-open')) // PdfEmbed loads its file only now
    }
    const closePopups = () => {
      document.querySelectorAll('.jet-popup--show-state').forEach((p) => {
        p.classList.remove('jet-popup--show-state')
        p.classList.add('jet-popup--hide-state')
        p.querySelectorAll<HTMLElement>('.jet-popup__overlay, .jet-popup__container').forEach((el) => (el.style.opacity = ''))
        p.setAttribute('aria-hidden', 'true')
      })
      document.body.classList.remove('jet-popup-prevent-scroll')
    }
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      // portfolio filter buttons (scripts.js): show matching items and re-run the layout
      const fbtn = t.closest<HTMLElement>('.filter-button-group button')
      if (fbtn) {
        fbtn.parentElement?.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === fbtn))
        const sel = fbtn.dataset.filter ?? '*'
        const items = fbtn.closest('.portfolio-block')?.querySelectorAll<HTMLElement>('.portfolio-items > article') ?? []
        items.forEach((el) => (el.style.display = sel === '*' || el.matches(sel) ? '' : 'none'))
        layoutPortfolios()
        window.dispatchEvent(new Event('resize'))
        return
      }
      if (t.closest('#scroll-top')) return window.scrollTo({top: 0, behavior: 'smooth'})
      // side panel
      if (t.closest('.side-bar-button')) return document.querySelector('.side-bar-area')?.classList.add('active')
      if (t.closest('.side-bar-area .close')) return document.querySelector('.side-bar-area')?.classList.remove('active')
      // nav buttons (pt-scripts.js): mobile header → mobile navigation block; desktop header → its navigation
      const butter = t.closest<HTMLElement>('.nav-button[data-type]')
      if (butter) {
        const mobileHeader = butter.closest<HTMLElement>('.mobile-type')
        const on = !butter.classList.contains('active')
        butter.classList.toggle('active', on)
        if (mobileHeader) {
          const nav = document.querySelector<HTMLElement>('.mobile-navigation-block .mobile-navigation')
          if (nav) nav.style.top = `${mobileHeader.offsetHeight + 15}px`
          document.querySelector('.mobile-navigation-block')?.classList.toggle('active', on)
        } else {
          document.querySelector(`.site-header ${butter.dataset.type}`)?.classList.toggle('active', on)
        }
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
      if (e.key === 'Enter' && (e.target as HTMLElement).id === 'scroll-top') window.scrollTo({top: 0, behavior: 'smooth'})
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
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', fixHeader)
      document.removeEventListener('play', onPlay, true)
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
