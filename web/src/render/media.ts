import {dataset, projectId} from '@/sanity/env'
import type {SanityFile, SanityImage} from './types'

/** image-<hash>-<w>x<h>-<ext> → parts */
export function imageInfo(img: SanityImage | undefined) {
  const ref = img?.asset?._ref
  const m = ref?.match(/^image-([a-f0-9]+)-(\d+)x(\d+)-(\w+)$/)
  if (!m) return null
  return {id: m[1], width: Number(m[2]), height: Number(m[3]), ext: m[4]}
}

/** Original-size CDN URL (same pixels as the WordPress original). Optional width for responsive variants. */
export function imageUrl(img: SanityImage | undefined, width?: number) {
  const i = imageInfo(img)
  if (!i) return ''
  const base = `https://cdn.sanity.io/images/${projectId}/${dataset}/${i.id}-${i.width}x${i.height}.${i.ext}`
  if (!width || width >= i.width || i.ext === 'svg' || i.ext === 'gif') return base
  return `${base}?w=${width}&fit=max&auto=format`
}

const WIDTHS = [300, 600, 768, 1024, 1536, 2048]
export function imageSrcSet(img: SanityImage | undefined) {
  const i = imageInfo(img)
  if (!i || i.ext === 'svg' || i.ext === 'gif') return undefined
  return [...WIDTHS.filter((w) => w < i.width).map((w) => `${imageUrl(img, w)} ${w}w`), `${imageUrl(img)} ${i.width}w`].join(', ')
}

/** file-<hash>-<ext> → CDN URL */
export function fileUrl(f: SanityFile | undefined) {
  const m = f?.asset?._ref?.match(/^file-([a-f0-9]+)-(\w+)$/)
  return m ? `https://cdn.sanity.io/files/${projectId}/${dataset}/${m[1]}.${m[2]}` : ''
}
