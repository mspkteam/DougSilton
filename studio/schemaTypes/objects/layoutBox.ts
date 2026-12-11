import {defineArrayMember, defineField, defineType} from 'sanity'
import {blockMembers} from '../blocks'

const style = 'style'

/** A row/column box (Elementor flex container). Holds other boxes and content blocks. */
export const layoutBox = defineType({
  name: 'layoutBox',
  title: 'Section / box',
  type: 'object',
  groups: [
    {name: 'content', title: 'Content', default: true},
    {name: style, title: 'Layout & style'},
  ],
  fields: [
    defineField({name: 'label', title: 'Name (only shown here)', type: 'string', group: 'content'}),
    defineField({
      name: 'children',
      title: 'Content',
      type: 'array',
      group: 'content',
      of: [defineArrayMember({type: 'layoutBox'}), ...blockMembers],
    }),
    defineField({name: 'link', type: 'link', group: 'content', description: 'Make the whole box clickable.'}),
    defineField({name: 'direction', type: 'responsiveString', group: style, description: 'row / column'}),
    defineField({name: 'justify', type: 'responsiveString', group: style}),
    defineField({name: 'alignItems', type: 'responsiveString', group: style}),
    defineField({name: 'gap', type: 'responsiveString', group: style}),
    defineField({name: 'wrap', type: 'responsiveString', group: style}),
    defineField({name: 'contentWidth', type: 'string', group: style, options: {list: ['boxed', 'full']}}),
    defineField({name: 'boxedWidth', type: 'string', group: style}),
    defineField({name: 'minHeight', type: 'responsiveString', group: style}),
    defineField({name: 'overflow', type: 'string', group: style}),
    defineField({
      name: 'background',
      type: 'object',
      group: style,
      options: {collapsible: true, collapsed: true},
      fields: [
        defineField({name: 'color', type: 'string'}),
        defineField({name: 'image', type: 'altImage'}),
        defineField({name: 'position', type: 'responsiveString'}),
        defineField({name: 'size', type: 'responsiveString'}),
        defineField({name: 'repeat', type: 'string'}),
      ],
    }),
    defineField({name: 'border', type: 'string', group: style, description: 'e.g. 1px solid #000'}),
    defineField({name: 'shadow', type: 'string', group: style, description: 'CSS box-shadow'}),
    defineField({name: 'box', title: 'Spacing & visibility', type: 'boxStyle', group: style}),
  ],
  preview: {
    select: {label: 'label', children: 'children', media: 'background.image'},
    prepare: ({label, children, media}) => ({
      title: label || 'Section',
      subtitle: `${children?.length ?? 0} item(s)`,
      media,
    }),
  },
})
