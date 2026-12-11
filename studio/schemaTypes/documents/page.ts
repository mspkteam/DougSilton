import {DocumentIcon} from '@sanity/icons/Document'
import {defineField, defineType} from 'sanity'
import {contentGroups, sectionsField, seoField, wpIdField} from './shared'

export const page = defineType({
  name: 'page',
  title: 'Page',
  type: 'document',
  icon: DocumentIcon,
  groups: contentGroups,
  fields: [
    defineField({name: 'title', title: 'Page title', type: 'string', group: 'content', validation: (r) => r.required()}),
    defineField({
      name: 'slug',
      title: 'URL slug',
      type: 'slug',
      group: 'content',
      description: 'The last part of the page address, e.g. "about" for dougsilton.com/about/.',
      options: {source: 'title', maxLength: 96},
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'parent',
      title: 'Parent page',
      type: 'reference',
      to: [{type: 'page'}],
      group: 'content',
      description: 'Optional. Nests this page under another, e.g. Dance → Memory Lane.',
    }),
    defineField({name: 'template', type: 'string', group: 'content', initialValue: 'landing', options: {list: [{title: 'Full width (landing)', value: 'landing'}, {title: 'Default', value: 'default'}]}, description: 'Theme page template.'}),
    defineField({name: 'hideFooter', title: 'Hide footer', type: 'boolean', group: 'content', initialValue: false, description: 'Page shows no site footer (as the home page).'}),
    sectionsField,
    seoField,
    wpIdField,
  ],
  preview: {
    select: {title: 'title', slug: 'slug.current', parent: 'parent.slug.current'},
    prepare: ({title, slug, parent}) => ({title, subtitle: `/${parent ? parent + '/' : ''}${slug ?? ''}/`}),
  },
})
