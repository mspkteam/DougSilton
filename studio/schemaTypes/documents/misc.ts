import {BlockContentIcon} from '@sanity/icons/BlockContent'
import {LinkIcon} from '@sanity/icons/Link'
import {MenuIcon} from '@sanity/icons/Menu'
import {PlayIcon} from '@sanity/icons/Play'
import {defineArrayMember, defineField, defineType} from 'sanity'
import {wpIdField} from './shared'

const navItemFields = [
  defineField({name: 'label', type: 'string', validation: (r) => r.required()}),
  defineField({name: 'link', type: 'link'}),
]
export const navigation = defineType({
  name: 'navigation',
  title: 'Menu',
  type: 'document',
  icon: MenuIcon,
  fields: [
    defineField({name: 'title', type: 'string', validation: (r) => r.required()}),
    defineField({
      name: 'items',
      type: 'array',
      of: [defineArrayMember({
        type: 'object',
        name: 'navItem',
        fields: [
          ...navItemFields,
          defineField({name: 'children', title: 'Sub-menu', type: 'array', of: [defineArrayMember({type: 'object', name: 'navSubItem', fields: navItemFields, preview: {select: {title: 'label'}}})]}),
        ],
        preview: {select: {title: 'label'}},
      })],
    }),
    wpIdField,
  ],
})

export const popup = defineType({
  name: 'popup',
  title: 'Popup',
  type: 'document',
  icon: BlockContentIcon,
  fields: [
    defineField({name: 'title', type: 'string', validation: (r) => r.required()}),
    defineField({name: 'sections', type: 'array', of: [defineArrayMember({type: 'layoutBox'})]}),
    defineField({name: 'width', type: 'string'}),
    defineField({name: 'triggerSelector', title: 'Open when clicking', type: 'string', description: 'CSS selector of the elements that open this popup, e.g. .flow-arts-popup'}),
    defineField({name: 'preventScrolling', type: 'boolean', initialValue: true}),
    defineField({name: 'closeOnOverlayClick', type: 'boolean', initialValue: true}),
    wpIdField,
  ],
})

export const album = defineType({
  name: 'album',
  title: 'Music album',
  type: 'document',
  icon: PlayIcon,
  fields: [
    defineField({name: 'title', type: 'string', validation: (r) => r.required()}),
    defineField({name: 'cover', type: 'altImage'}),
    defineField({name: 'artist', type: 'string'}),
    defineField({name: 'tracks', type: 'array', of: [defineArrayMember({type: 'object', name: 'track', fields: [
      {name: 'title', type: 'string'}, {name: 'file', type: 'file', options: {accept: 'audio/*'}}, {name: 'url', type: 'url'}, {name: 'duration', type: 'string'},
    ], preview: {select: {title: 'title', subtitle: 'duration'}}})]}),
    defineField({name: 'releaseDate', type: 'date'}),
    defineField({name: 'allowDownload', title: 'Show download buttons', type: 'boolean'}),
    defineField({name: 'links', type: 'array', of: [defineArrayMember({type: 'object', name: 'albumLink', fields: [{name: 'label', type: 'string'}, {name: 'url', type: 'url'}]})]}),
    wpIdField,
  ],
})

export const redirect = defineType({
  name: 'redirect',
  title: 'Redirect',
  type: 'document',
  icon: LinkIcon,
  fields: [
    defineField({name: 'from', type: 'string', description: 'Old path, e.g. /old-page/', validation: (r) => r.required()}),
    defineField({name: 'to', type: 'string', description: 'New path or full address', validation: (r) => r.required()}),
    defineField({name: 'permanent', type: 'boolean', initialValue: true}),
  ],
  preview: {select: {title: 'from', subtitle: 'to'}},
})
