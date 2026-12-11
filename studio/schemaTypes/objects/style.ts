import {defineField, defineType} from 'sanity'

/** A value that can differ on desktop / tablet / mobile. Leave tablet/mobile empty to inherit. */
export const responsiveString = defineType({
  name: 'responsiveString',
  title: 'Responsive value',
  type: 'object',
  options: {columns: 3},
  fields: [
    defineField({name: 'desktop', title: 'Desktop', type: 'string'}),
    defineField({name: 'tablet', title: 'Tablet', type: 'string'}),
    defineField({name: 'mobile', title: 'Mobile', type: 'string'}),
  ],
})

export const typography = defineType({
  name: 'typography',
  title: 'Text style',
  type: 'object',
  options: {collapsible: true, collapsed: true},
  fields: [
    defineField({
      name: 'fontFamily',
      type: 'string',
      options: {list: ['Montserrat', 'Roboto', 'Roboto Slab']},
    }),
    defineField({name: 'fontWeight', type: 'string', options: {list: ['100', '200', '300', '400', '500', '600', '700', '800', '900']}}),
    defineField({name: 'fontSize', type: 'responsiveString', description: 'e.g. 24px'}),
    defineField({name: 'lineHeight', type: 'responsiveString'}),
    defineField({name: 'letterSpacing', type: 'responsiveString'}),
    defineField({
      name: 'textTransform',
      type: 'string',
      options: {list: ['none', 'uppercase', 'lowercase', 'capitalize']},
    }),
  ],
})

/** Spacing, size and visibility shared by every block. */
export const boxStyle = defineType({
  name: 'boxStyle',
  title: 'Spacing & visibility',
  type: 'object',
  options: {collapsible: true, collapsed: true},
  fields: [
    defineField({name: 'padding', type: 'responsiveString', description: 'top right bottom left, e.g. 20px 0 20px 0'}),
    defineField({name: 'margin', type: 'responsiveString'}),
    defineField({name: 'width', type: 'responsiveString', description: 'e.g. 50% or auto'}),
    defineField({name: 'alignSelf', type: 'responsiveString'}),
    defineField({name: 'hideOnDesktop', type: 'boolean'}),
    defineField({name: 'hideOnTablet', type: 'boolean'}),
    defineField({name: 'hideOnMobile', type: 'boolean'}),
    defineField({name: 'anchorId', title: 'Anchor ID', type: 'string', description: 'For #links to this spot.'}),
    defineField({name: 'cssClass', title: 'CSS class', type: 'string', hidden: true}),
  ],
})

export const link = defineType({
  name: 'link',
  title: 'Link',
  type: 'object',
  options: {collapsible: true},
  fields: [
    defineField({name: 'page', title: 'Page on this site', type: 'reference', to: [{type: 'page'}, {type: 'portfolio'}]}),
    defineField({name: 'url', title: 'Or web address', type: 'string', description: 'Full address, #anchor, mailto: or tel:'}),
    defineField({name: 'popup', title: 'Or open popup', type: 'reference', to: [{type: 'popup'}]}),
    defineField({name: 'newTab', title: 'Open in new tab', type: 'boolean'}),
  ],
})

export const altImage = defineType({
  name: 'altImage',
  title: 'Image',
  type: 'image',
  options: {hotspot: true},
  fields: [
    defineField({name: 'alt', title: 'Description (for screen readers & SEO)', type: 'string'}),
    defineField({name: 'caption', type: 'string'}),
  ],
})
