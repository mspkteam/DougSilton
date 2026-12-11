import type {Metadata} from 'next'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://dougsilton.com'),
}

// Body classes the bundled Novo/Elementor CSS depends on (see scripts/frontend/build_legacy_css.py).
const BODY = 'wp-theme-novo wp-child-theme-novo-child site-light header_type_1747 header_space_yes mobile_false nav_hover_style1 lazyload_false elementor-default elementor-kit-7'

export default function RootLayout({children}: LayoutProps<'/'>) {
  return (
    <html lang="en-US">
      <head>
        {/* original theme + plugin stylesheets, bundled in live order */}
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        <link rel="stylesheet" href="/legacy/site.css" />
      </head>
      <body className={BODY}>{children}</body>
    </html>
  )
}
