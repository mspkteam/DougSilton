import {page} from './documents/page'
import {seo} from './objects/seo'
import {siteSettings} from './singletons/siteSettings'

export const singletonTypes = new Set(['siteSettings'])

export const schemaTypes = [page, siteSettings, seo]
