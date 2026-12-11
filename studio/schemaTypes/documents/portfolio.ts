import {ImagesIcon} from '@sanity/icons/Images'
import {TagIcon} from '@sanity/icons/Tag'
import {defineArrayMember, defineField, defineType} from 'sanity'
import {contentGroups, sectionsField, seoField, wpIdField} from './shared'

export const portfolioCategory = defineType({
  name: 'portfolioCategory',
  title: 'Portfolio category',
  type: 'document',
  icon: TagIcon,
  fields: [
    defineField({name: 'title', type: 'string', validation: (r) => r.required()}),
    defineField({name: 'slug', type: 'slug', options: {source: 'title'}, validation: (r) => r.required()}),
    wpIdField,
  ],
})

export const portfolio = defineType({
  name: 'portfolio',
  title: 'Portfolio project',
  type: 'document',
  icon: ImagesIcon,
  groups: [...contentGroups, {name: 'layout', title: 'Gallery layout'}],
  fields: [
    defineField({name: 'title', type: 'string', group: 'content', validation: (r) => r.required()}),
    defineField({name: 'slug', type: 'slug', group: 'content', options: {source: 'title'}, validation: (r) => r.required()}),
    defineField({name: 'coverImage', title: 'Cover image', type: 'altImage', group: 'content'}),
    defineField({name: 'categories', type: 'array', group: 'content', of: [defineArrayMember({type: 'reference', to: [{type: 'portfolioCategory'}]})]}),
    defineField({name: 'gallery', title: 'Photos', type: 'array', group: 'content', of: [defineArrayMember({type: 'altImage'})], options: {layout: 'grid'}, description: 'Drag to reorder.'}),
    defineField({name: 'externalLink', title: 'Link project to', type: 'link', group: 'content', description: 'Optional. Grid tiles open this instead of the project page.'}),
    sectionsField,
    defineField({name: 'galleryStyle', type: 'string', group: 'layout', options: {list: ['grid', 'masonry']}}),
    defineField({name: 'columns', type: 'number', group: 'layout'}),
    seoField,
    wpIdField,
  ],
  preview: {select: {title: 'title', media: 'coverImage'}},
})
