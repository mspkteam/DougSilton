import {defineArrayMember, defineField, defineType} from 'sanity'

const wpId = defineField({name: 'wpId', type: 'number', readOnly: true, hidden: true})
const sections = defineField({name: 'sections', title: 'Layout', type: 'array', of: [defineArrayMember({type: 'layoutBox'})]})

/** Header = Novo header builder (logo text, side-panel toggle, main menu). */
export const header = defineType({
  name: 'header',
  title: 'Header',
  type: 'document',
  fields: [
    defineField({name: 'logoText', title: 'Logo text', type: 'string'}),
    defineField({name: 'navigation', title: 'Main menu', type: 'reference', to: [{type: 'navigation'}]}),
    defineField({name: 'sidebarToggle', title: 'Show side-panel button', type: 'boolean'}),
    defineField({name: 'sidebarWord', title: 'Side-panel background word', type: 'string'}),
    defineField({name: 'sidebarLogo', title: 'Side-panel logo', type: 'altImage'}),
    defineField({name: 'sidebarMenuTitle', title: 'Side-panel menu heading', type: 'string'}),
    defineField({name: 'sidebarSocialTitle', title: 'Side-panel social heading', type: 'string'}),
    defineField({name: 'sidebarSocials', title: 'Side-panel social links', type: 'array', of: [defineArrayMember({type: 'object', name: 'social', fields: [{name: 'label', type: 'string'}, {name: 'icon', type: 'string'}, {name: 'url', type: 'url'}], preview: {select: {title: 'label', subtitle: 'url'}}})]}),
    defineField({name: 'position', type: 'string', options: {list: ['fixed', 'static']}, hidden: true}),
    defineField({name: 'menuHoverStyle', type: 'string', hidden: true}),
    defineField({name: 'submenuBorderColor', title: 'Sub-menu border colour', type: 'string'}),
    sections,
    wpId,
  ],
  preview: {prepare: () => ({title: 'Header'})},
})

export const footer = defineType({
  name: 'footer',
  title: 'Footer',
  type: 'document',
  fields: [sections, wpId],
  preview: {prepare: () => ({title: 'Footer'})},
})
