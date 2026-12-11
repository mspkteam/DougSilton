import {defineArrayMember, defineField, defineType} from 'sanity'

const make = (name: string, title: string) =>
  defineType({
    name,
    title,
    type: 'document',
    fields: [
      defineField({name: 'sections', title: 'Layout', type: 'array', of: [defineArrayMember({type: 'layoutBox'})]}),
      defineField({name: 'wpId', type: 'number', readOnly: true, hidden: true}),
    ],
    preview: {prepare: () => ({title})},
  })

export const header = make('header', 'Header')
export const footer = make('footer', 'Footer')
