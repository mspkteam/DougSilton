import {CogIcon} from '@sanity/icons/Cog'
import {defineArrayMember, defineField, defineType} from 'sanity'

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  icon: CogIcon,
  fields: [
    defineField({name: 'siteName', title: 'Site name', type: 'string', validation: (r) => r.required()}),
    defineField({name: 'logo', title: 'Logo', type: 'image'}),
    defineField({
      name: 'homepage',
      title: 'Homepage',
      type: 'reference',
      to: [{type: 'page'}],
      description: 'The page shown at dougsilton.com/.',
    }),
    defineField({name: 'tagline', type: 'string'}),
    defineField({
      name: 'portfolioMenu',
      title: 'Portfolio page menu',
      type: 'reference',
      to: [{type: 'navigation'}],
      description: 'Menu shown under the title of every portfolio project page.',
    }),
    defineField({
      name: 'preloader',
      title: 'Loading screen',
      type: 'object',
      fields: [
        defineField({name: 'show', type: 'boolean', initialValue: true}),
        defineField({name: 'staticWord', type: 'string'}),
        defineField({name: 'words', type: 'array', of: [defineArrayMember({type: 'string'})]}),
      ],
    }),
    defineField({
      name: 'socials',
      title: 'Social links',
      type: 'array',
      of: [defineArrayMember({type: 'object', name: 'social', fields: [{name: 'label', type: 'string'}, {name: 'icon', type: 'string'}, {name: 'url', type: 'url'}], preview: {select: {title: 'label', subtitle: 'url'}}})],
    }),
    defineField({name: 'seo', title: 'Default SEO', type: 'seo'}),
  ],
  preview: {prepare: () => ({title: 'Site settings'})},
})
