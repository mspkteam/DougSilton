import {PortableText, type PortableTextBlock, type PortableTextComponents} from 'next-sanity'
import {linkProps} from './link'
import type {LinkValue, RenderCtx} from './types'

// Newlines inside spans (WordPress <br>) are rendered as <br> by Portable Text's default hardBreak.
function components(ctx: RenderCtx, inline: boolean): PortableTextComponents {
  return {
    // inline: no <p> wrapper (as Elementor outputs bare editor text); separate blocks by a line break
    block: inline ? {normal: ({children, index}) => <>{index > 0 && <br />}{children}</>} : undefined,
    marks: {
      link: ({value, children}) => <a {...linkProps(value as LinkValue, ctx)}>{children}</a>,
      textColor: ({value, children}) => <span style={{color: (value as {value?: string}).value}}>{children}</span>,
      underline: ({children}) => <u>{children}</u>,
    },
  }
}

export function RichText({value, ctx, inline = false}: {value: unknown; ctx: RenderCtx; inline?: boolean}) {
  if (!Array.isArray(value) || value.length === 0) return null
  return <PortableText value={value as PortableTextBlock[]} components={components(ctx, inline)} onMissingComponent={false} />
}
