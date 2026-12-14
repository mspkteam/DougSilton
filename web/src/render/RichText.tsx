import {PortableText, type PortableTextBlock, type PortableTextComponents} from 'next-sanity'
import {linkProps} from './link'
import type {LinkValue, RenderCtx} from './types'

// Flag emoji are drawn as images (Twemoji, as WordPress does): Windows has no flag glyphs and shows "AU" instead.
// 2 regional-indicator letters, or a black flag + tag letters (England, Scotland, Wales).
const FLAG = /([\u{1F1E6}-\u{1F1FF}]{2}|\u{1F3F4}[\u{E0061}-\u{E007F}]+)/u

type Child = {_type: string; _key?: string; text?: string; marks?: string[]}
function withFlags(value: unknown[]) {
  return (value as {children?: Child[]}[]).map((b) =>
    b.children?.some((c) => c.text && FLAG.test(c.text))
      ? {
          ...b,
          children: b.children.flatMap((c): Child[] =>
            c.text
              ? c.text.split(FLAG).flatMap((t, i) => (!t ? [] : [i % 2 ? {_type: 'flag', _key: `${c._key}-${i}`, text: t} : {...c, _key: `${c._key}-${i}`, text: t}]))
              : [c],
          ),
        }
      : b,
  )
}

function Flag({emoji}: {emoji: string}) {
  const code = Array.from(emoji, (ch) => ch.codePointAt(0)!.toString(16)).join('-')
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="flag-emoji" src={`/legacy/flags/${code}.svg`} alt={emoji} width={20} height={20} loading="lazy" decoding="async" />
}

// Newlines inside spans (WordPress <br>) are rendered as <br> by Portable Text's default hardBreak.
function components(ctx: RenderCtx, inline: boolean): PortableTextComponents {
  return {
    // inline: no <p> wrapper (as Elementor outputs bare editor text); separate blocks by a line break
    block: inline ? {normal: ({children, index}) => <>{index > 0 && <br />}{children}</>} : undefined,
    types: {flag: ({value}) => <Flag emoji={(value as {text: string}).text} />},
    marks: {
      link: ({value, children}) => <a {...linkProps(value as LinkValue, ctx)}>{children}</a>,
      textColor: ({value, children}) => <span style={{color: (value as {value?: string}).value}}>{children}</span>,
      underline: ({children}) => <u>{children}</u>,
    },
  }
}

export function RichText({value, ctx, inline = false}: {value: unknown; ctx: RenderCtx; inline?: boolean}) {
  if (!Array.isArray(value) || value.length === 0) return null
  return <PortableText value={withFlags(value) as unknown as PortableTextBlock[]} components={components(ctx, inline)} onMissingComponent={false} />
}
