import {defineArrayMember, defineField, defineType, type FieldDefinition} from 'sanity'

const style = 'style'
const groups = [
  {name: 'content', title: 'Content', default: true},
  {name: style, title: 'Style'},
]
const box = defineField({name: 'box', title: 'Spacing & visibility', type: 'boxStyle', group: style})
const color = (name: string, title?: string) => defineField({name, title, type: 'string', group: style, description: 'e.g. #000000'})
const align = defineField({name: 'align', type: 'responsiveString', group: style, description: 'left / center / right'})
const typo = (name = 'typography', title = 'Text style') => defineField({name, title, type: 'typography', group: style})

function block(name: string, title: string, fields: FieldDefinition[], preview: {title: string; subtitle?: string}) {
  return defineType({
    name,
    title,
    type: 'object',
    groups,
    fields: [...fields.map((f) => ({group: 'content', ...f}) as FieldDefinition), box],
    preview: {select: {t: preview.title}, prepare: ({t}) => ({title: String(t ?? title).replace(/<[^>]+>/g, ''), subtitle: title})},
  })
}

export const richText = defineType({
  name: 'richText',
  title: 'Formatted text',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [
        {title: 'Normal', value: 'normal'},
        {title: 'Heading 2', value: 'h2'},
        {title: 'Heading 3', value: 'h3'},
        {title: 'Heading 4', value: 'h4'},
        {title: 'Heading 5', value: 'h5'},
        {title: 'Heading 6', value: 'h6'},
        {title: 'Quote', value: 'blockquote'},
      ],
      marks: {
        decorators: [
          {title: 'Bold', value: 'strong'},
          {title: 'Italic', value: 'em'},
          {title: 'Underline', value: 'underline'},
        ],
        annotations: [
          {name: 'link', type: 'link', title: 'Link'},
          {name: 'textColor', type: 'object', title: 'Colour', fields: [{name: 'value', type: 'string'}]},
        ],
      },
    }),
  ],
})

export const heading = block('heading', 'Heading', [
  defineField({name: 'text', type: 'string', validation: (r) => r.required()}),
  defineField({name: 'level', type: 'string', options: {list: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'p', 'span']}, initialValue: 'h2'}),
  defineField({name: 'description', type: 'richText', description: 'Optional text under the heading.'}),
  defineField({name: 'link', type: 'link'}),
  defineField({name: 'variant', type: 'string', group: style, options: {list: ['standard', 'novo']}, initialValue: 'standard'}),
  defineField({name: 'decor', type: 'string', group: style, description: 'Novo heading decoration'}),
  color('color', 'Colour'),
  color('hoverColor', 'Hover colour'),
  typo(),
  typo('descriptionTypography', 'Description text style'),
  align,
], {title: 'text'})

export const textBlock = block('textBlock', 'Text', [
  defineField({name: 'content', type: 'richText'}),
  // Elementor outputs text without <p> wrappers when the source had none (no paragraph spacing).
  defineField({name: 'plain', title: 'Without paragraph spacing', type: 'boolean', hidden: true}),
  color('color', 'Colour'),
  typo(),
  align,
], {title: 'content.0.children.0.text'})

export const imageBlock = block('imageBlock', 'Image', [
  defineField({name: 'image', type: 'altImage', validation: (r) => r.required()}),
  defineField({name: 'link', type: 'link'}),
  defineField({name: 'width', type: 'responsiveString', group: style}),
  defineField({name: 'height', type: 'responsiveString', group: style}),
  defineField({name: 'objectFit', type: 'responsiveString', group: style, description: 'cover / contain / fill'}),
  defineField({name: 'objectPosition', type: 'responsiveString', group: style}),
  align,
], {title: 'image.alt'})

export const video = block('video', 'Video', [
  defineField({name: 'url', title: 'YouTube / Vimeo address', type: 'url', validation: (r) => r.required()}),
  defineField({name: 'aspectRatio', type: 'string', group: style, initialValue: '169', options: {list: ['169', '219', '43', '32', '11', '916']}}),
], {title: 'url'})

export const button = block('button', 'Button', [
  defineField({name: 'label', type: 'string', validation: (r) => r.required()}),
  defineField({name: 'link', type: 'link'}),
  defineField({name: 'icon', type: 'string', description: 'Icon name (Font Awesome), optional'}),
  defineField({name: 'iconPosition', type: 'string', options: {list: ['left', 'right']}}),
  defineField({name: 'variant', type: 'string', group: style, options: {list: ['standard', 'novo', 'novo-style2']}, initialValue: 'standard'}),
  color('color', 'Text colour'),
  color('backgroundColor', 'Background colour'),
  color('hoverColor', 'Hover colour'),
  defineField({name: 'padding', type: 'responsiveString', group: style}),
  typo(),
  align,
], {title: 'label'})

export const iconList = block('iconList', 'Icon list', [
  defineField({
    name: 'items',
    type: 'array',
    of: [defineArrayMember({type: 'object', name: 'iconListItem', fields: [
      {name: 'text', type: 'string'}, {name: 'icon', type: 'string'}, {name: 'link', type: 'link'},
    ], preview: {select: {title: 'text'}}})],
  }),
  defineField({name: 'inline', title: 'Show items in a row', type: 'boolean'}),
  defineField({name: 'spaceBetween', type: 'responsiveString', group: style}),
  defineField({name: 'divider', type: 'object', group: style, fields: [
    {name: 'show', type: 'boolean'}, {name: 'color', type: 'string'}, {name: 'weight', type: 'string'}, {name: 'height', type: 'string'},
  ]}),
  color('iconColor', 'Icon colour'),
  color('textColor', 'Text colour'),
  defineField({name: 'iconSize', type: 'string', group: style}),
  defineField({name: 'textIndent', type: 'string', group: style}),
  typo(),
  align,
], {title: 'items.0.text'})

export const divider = block('divider', 'Divider', [
  defineField({name: 'text', type: 'string'}),
  defineField({name: 'width', type: 'responsiveString', group: style}),
  defineField({name: 'weight', type: 'string', group: style}),
  defineField({name: 'gap', type: 'string', group: style}),
  color('color', 'Colour'),
  align,
], {title: 'text'})

export const spacer = block('spacer', 'Spacer', [
  defineField({name: 'height', type: 'responsiveString'}),
], {title: 'height.desktop'})

export const gallery = block('gallery', 'Photo gallery', [
  defineField({name: 'images', type: 'array', of: [defineArrayMember({type: 'altImage'})], options: {layout: 'grid'}}),
  defineField({name: 'columns', type: 'number', group: style}),
  defineField({name: 'spacing', type: 'string', group: style}),
  defineField({name: 'lightbox', title: 'Open photos in a lightbox', type: 'boolean', initialValue: true}),
], {title: 'images.0.alt'})

export const portfolioGrid = block('portfolioGrid', 'Portfolio grid', [
  defineField({name: 'projects', type: 'array', of: [defineArrayMember({type: 'reference', to: [{type: 'portfolio'}]})]}),
  defineField({name: 'categories', type: 'array', of: [defineArrayMember({type: 'reference', to: [{type: 'portfolioCategory'}]})], description: 'Or show all projects in these categories'}),
  defineField({name: 'limit', type: 'number'}),
  defineField({name: 'layout', type: 'string', group: style, options: {list: ['grid', 'masonry']}}),
  defineField({name: 'columns', type: 'responsiveString', group: style}),
  defineField({name: 'gap', type: 'string', group: style}),
  defineField({name: 'itemRatio', type: 'string', group: style}),
  defineField({name: 'showFilter', type: 'boolean', group: style}),
  defineField({name: 'filterAlign', type: 'string', group: style}),
  defineField({name: 'openAsPopup', title: 'Open photos in popup gallery', type: 'boolean'}),
  defineField({name: 'newTab', type: 'boolean'}),
], {title: 'projects.0.title'})

export const audioPlayer = block('audioPlayer', 'Audio player', [
  defineField({name: 'file', type: 'file', options: {accept: 'audio/*'}}),
  defineField({name: 'url', title: 'Or audio address', type: 'url'}),
  defineField({name: 'loop', type: 'boolean'}),
  defineField({name: 'colors', type: 'object', group: style, fields: [
    {name: 'button', type: 'string'}, {name: 'buttonBackground', type: 'string'}, {name: 'time', type: 'string'},
    {name: 'rail', type: 'string'}, {name: 'progress', type: 'string'}, {name: 'volume', type: 'string'}, {name: 'background', type: 'string'},
  ]}),
  defineField({name: 'buttonSize', type: 'string', group: style}),
], {title: 'url'})

export const iconBox = block('iconBox', 'Icon box', [
  defineField({name: 'icon', type: 'string'}),
  defineField({name: 'title', type: 'string'}),
  defineField({name: 'text', type: 'text', rows: 3}),
  defineField({name: 'link', type: 'link'}),
  defineField({name: 'view', type: 'string', group: style, options: {list: ['default', 'stacked', 'framed']}}),
  color('primaryColor', 'Icon colour'),
  color('secondaryColor', 'Icon background'),
  color('hoverColor', 'Hover colour'),
  color('titleColor', 'Title colour'),
  defineField({name: 'iconSize', type: 'string', group: style}),
  defineField({name: 'borderWidth', type: 'string', group: style}),
  typo('titleTypography', 'Title text style'),
], {title: 'title'})

export const iconBoxGrid = block('iconBoxGrid', 'Icon boxes (grid)', [
  defineField({name: 'items', type: 'array', of: [defineArrayMember({type: 'object', name: 'iconBoxItem', fields: [
    {name: 'icon', type: 'string'}, {name: 'title', type: 'string'}, {name: 'text', type: 'richText'}, {name: 'link', type: 'link'},
  ], preview: {select: {title: 'title'}}})]}),
  defineField({name: 'columns', type: 'responsiveString', group: style}),
  defineField({name: 'iconSize', type: 'string', group: style}),
  defineField({name: 'variant', type: 'string', group: style}),
], {title: 'items.0.title'})

export const banner = block('banner', 'Hero banner', [
  defineField({name: 'slides', type: 'array', of: [defineArrayMember({type: 'object', name: 'bannerSlide', fields: [
    {name: 'image', type: 'altImage'}, {name: 'heading', type: 'string'}, {name: 'subheading', type: 'string'}, {name: 'text', type: 'text', rows: 3}, {name: 'link', type: 'link'}, {name: 'linkLabel', type: 'string'},
    {name: 'headingLevel', type: 'string'}, {name: 'verticalAlign', type: 'string'}, {name: 'textAlign', type: 'string'}, {name: 'linkStyle', type: 'string'},
    {name: 'textColor', type: 'string'}, {name: 'subTextColor', type: 'string'}, {name: 'buttonColor', type: 'string'}, {name: 'buttonHoverColor', type: 'string'},
  ], preview: {select: {title: 'heading', media: 'image'}}})]}),
  defineField({name: 'calendarEmbedUrl', title: 'Calendar embed URL', type: 'url', description: 'Google Calendar shown in the Calendar panel (replaces the first calendar link).'}),
  defineField({name: 'about', type: 'object', fields: [
    {name: 'label', type: 'string'}, {name: 'image', type: 'altImage'}, {name: 'subheading', type: 'string'},
    {name: 'heading', type: 'string'}, {name: 'text', type: 'text', rows: 5}, {name: 'linkLabel', type: 'string'}, {name: 'link', type: 'link'},
  ]}),
  defineField({name: 'categoriesLabel', type: 'string'}),
  defineField({name: 'categories', type: 'array', of: [defineArrayMember({type: 'object', name: 'bannerCategory', fields: [
    {name: 'label', type: 'string'}, {name: 'link', type: 'link'},
  ]})]}),
  defineField({name: 'socials', type: 'array', of: [defineArrayMember({type: 'object', name: 'bannerSocial', fields: [
    {name: 'label', type: 'string'}, {name: 'icon', type: 'string'}, {name: 'url', type: 'url'},
  ]})]}),
  defineField({name: 'dotsPosition', type: 'string', group: style}),
  defineField({name: 'externalIndent', type: 'boolean', group: style}),
  typo('aboutHeadingTypography', 'About heading text style'),
], {title: 'slides.0.heading'})

export const musicAlbum = block('musicAlbum', 'Music album', [
  defineField({name: 'album', type: 'reference', to: [{type: 'album'}], validation: (r) => r.required()}),
  typo('albumTypography', 'Album title text style'),
  typo('listTypography', 'Track list text style'),
], {title: 'album.title'})

export const bookingForm = block('bookingForm', 'Booking form', [
  defineField({name: 'successMessage', type: 'text', rows: 2}),
  color('buttonColor', 'Button colour'),
  color('buttonHoverColor', 'Button hover colour'),
  align,
], {title: 'successMessage'})

export const menu = block('menu', 'Menu', [
  defineField({name: 'navigation', type: 'reference', to: [{type: 'navigation'}], validation: (r) => r.required()}),
  typo(),
  align,
], {title: 'navigation.title'})

export const htmlEmbed = block('htmlEmbed', 'Embed (map, video, widget)', [
  defineField({name: 'code', type: 'text', rows: 6, description: 'Only trusted embeds (Google Maps, YouTube, Ko-fi…). Scripts are removed.'}),
], {title: 'code'})

export const pdfEmbed = block('pdfEmbed', 'PDF viewer', [
  defineField({name: 'file', title: 'PDF file', type: 'file', options: {accept: 'application/pdf'}, validation: (r) => r.required()}),
  defineField({name: 'width', type: 'string', group: style, description: 'e.g. 100%'}),
  defineField({name: 'height', type: 'string', group: style, description: 'e.g. 900px'}),
], {title: 'file.asset.originalFilename'})

export const blockTypes = [
  heading, textBlock, imageBlock, video, button, iconList, divider, spacer, gallery, portfolioGrid,
  audioPlayer, iconBox, iconBoxGrid, banner, musicAlbum, bookingForm, menu, htmlEmbed, pdfEmbed,
]
export const blockMembers = blockTypes.map((t) => defineArrayMember({type: t.name}))
