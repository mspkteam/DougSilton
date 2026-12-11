/* Loose structural types for the Sanity section tree (schema: studio/schemaTypes). */

export type Resp = {desktop?: string; tablet?: string; mobile?: string}

export type Typo = {
  fontFamily?: string
  fontWeight?: string
  fontSize?: Resp
  lineHeight?: Resp
  letterSpacing?: Resp
  textTransform?: string
}

export type BoxStyle = {
  padding?: Resp
  margin?: Resp
  width?: Resp
  alignSelf?: Resp
  hideOnDesktop?: boolean
  hideOnTablet?: boolean
  hideOnMobile?: boolean
  anchorId?: string
  cssClass?: string
}

export type Ref = {_ref: string; _type?: 'reference'}

export type SanityImage = {
  _type?: string
  _key?: string
  asset?: Ref
  alt?: string
  caption?: string
  hotspot?: unknown
  crop?: unknown
}

export type SanityFile = {_type?: string; asset?: Ref}

export type LinkValue = {
  page?: Ref
  url?: string
  popup?: Ref
  newTab?: boolean
}

/** Any block or layout box in a sections tree. */
export type Node = {
  _type: string
  _key: string
  box?: BoxStyle
  [field: string]: unknown
}

export type LayoutBoxNode = Node & {
  _type: 'layoutBox'
  label?: string
  children?: Node[]
  link?: LinkValue
  direction?: Resp
  justify?: Resp
  alignItems?: Resp
  gap?: Resp
  wrap?: Resp
  contentWidth?: 'boxed' | 'full'
  boxedWidth?: string
  minHeight?: Resp
  overflow?: string
  background?: {color?: string; image?: SanityImage; position?: Resp; size?: Resp; repeat?: string}
  border?: string
  shadow?: string
}

export type NavItem = {_key: string; label: string; link?: LinkValue; children?: NavItem[]}
export type Navigation = {_id: string; title: string; items?: NavItem[]; wpId?: number}

export type PortfolioLite = {
  _id: string
  title: string
  slug: string
  coverImage?: SanityImage
  categories?: Ref[]
  externalLink?: LinkValue
  gallery?: SanityImage[]
  wpId?: number
}

export type Album = {
  _id: string
  title: string
  allowDownload?: boolean
  tracks?: {_key: string; title?: string; duration?: string; url?: string; file?: SanityFile}[]
  links?: {_key: string; label?: string; url?: string}[]
}

export type PopupDoc = {_id: string; title: string; sections?: Node[]; wpId?: number; width?: string}

/** Site-wide data every renderer needs (resolved once per request, cached). */
export type RenderCtx = {
  paths: Record<string, string>
  navigations: Record<string, Navigation>
  portfolios: Record<string, PortfolioLite>
  categories: Record<string, {_id: string; title: string; slug: string; wpId?: number}>
  albums: Record<string, Album>
  /** css scope: `.elementor-<id>` */
  scope: string
}
