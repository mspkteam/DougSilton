import {defineArrayMember, defineField} from 'sanity'

export const sectionsField = defineField({
  name: 'sections',
  title: 'Page sections',
  type: 'array',
  group: 'content',
  of: [defineArrayMember({type: 'layoutBox'})],
})
export const seoField = defineField({name: 'seo', title: 'SEO', type: 'seo', group: 'seo'})
export const wpIdField = defineField({name: 'wpId', title: 'WordPress ID', type: 'number', readOnly: true, hidden: true})
export const contentGroups = [
  {name: 'content', title: 'Content', default: true},
  {name: 'seo', title: 'SEO'},
]
