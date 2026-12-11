import {blockTypes, richText} from './blocks'
import {album, navigation, popup, redirect} from './documents/misc'
import {page} from './documents/page'
import {portfolio, portfolioCategory} from './documents/portfolio'
import {layoutBox} from './objects/layoutBox'
import {seo} from './objects/seo'
import {altImage, boxStyle, link, responsiveString, typography} from './objects/style'
import {footer, header} from './singletons/chrome'
import {siteSettings} from './singletons/siteSettings'

export const singletonTypes = new Set(['siteSettings', 'header', 'footer'])

export const schemaTypes = [
  page, portfolio, portfolioCategory, navigation, popup, album, redirect,
  siteSettings, header, footer,
  layoutBox, ...blockTypes, richText,
  seo, responsiveString, typography, boxStyle, link, altImage,
]
