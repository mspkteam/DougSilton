import type {StructureResolver} from 'sanity/structure'

const single = (S: Parameters<StructureResolver>[0], type: string, title: string) =>
  S.listItem().title(title).id(type).child(S.document().schemaType(type).documentId(type))

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Website')
    .items([
      S.documentTypeListItem('page').title('Pages'),
      S.documentTypeListItem('portfolio').title('Portfolio projects'),
      S.documentTypeListItem('portfolioCategory').title('Portfolio categories'),
      S.documentTypeListItem('album').title('Music albums'),
      S.divider(),
      S.documentTypeListItem('navigation').title('Menus'),
      S.documentTypeListItem('popup').title('Popups'),
      single(S, 'header', 'Header'),
      single(S, 'footer', 'Footer'),
      S.divider(),
      single(S, 'siteSettings', 'Site settings'),
      S.documentTypeListItem('redirect').title('Redirects'),
    ])
