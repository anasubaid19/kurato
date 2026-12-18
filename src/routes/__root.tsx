import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useRouterState,
} from '@tanstack/react-router'
import { ThemeProvider } from 'next-themes'
import { ToggleTheme } from '@/components/toggle-theme'
import { ShaderMetal } from '@/components/ui/shader-metal'
import { getOrigin } from '@/lib/public.functions'
import appCss from '../styles.css?url'

const DESCRIPTION = 'Barang dari Shopee dan Tokopedia yang sudah dikurasi, disusun per kategori.'

export const Route = createRootRoute({
  loader: () => getOrigin(),
  head: ({ loaderData: origin }) => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'kurato' },
      { name: 'description', content: DESCRIPTION },
      { property: 'og:site_name', content: 'kurato' },
      { property: 'og:type', content: 'website' },
      { property: 'og:title', content: 'kurato' },
      { property: 'og:description', content: DESCRIPTION },
      { name: 'twitter:card', content: 'summary_large_image' },
      ...(origin
        ? [
            { property: 'og:url', content: `${origin}/` },
            { property: 'og:image', content: `${origin}/og-image.png` },
            { property: 'og:image:width', content: '1200' },
            { property: 'og:image:height', content: '630' },
            { property: 'og:image:alt', content: 'kurato: barang Shopee dan Tokopedia pilihan' },
          ]
        : []),
      { name: 'theme-color', content: '#171717' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg', sizes: 'any' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/manifest.webmanifest' },
    ],
  }),
  component: Root,
  notFoundComponent: () => (
    <div className="py-32 text-center">
      <h1 className="text-title">Halaman tidak ditemukan</h1>
      <Link
        to="/"
        className="mt-4 inline-flex min-h-11 items-center text-label underline underline-offset-4"
      >
        Kembali ke semua kategori
      </Link>
    </div>
  ),
})

function Root() {
  const isAdmin = useRouterState({ select: (s) => s.location.pathname.startsWith('/admin') })
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {isAdmin ? (
            <Outlet />
          ) : (
            <div className="relative isolate flex min-h-dvh flex-col pt-4 [--muted-foreground:oklch(0.42_0_0)] dark:[--muted-foreground:oklch(0.8_0_0)]">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[26rem] opacity-35 [mask-image:linear-gradient(#000_35%,transparent)] dark:opacity-30"
              >
                <ShaderMetal metal="graphite" ribbons={2} speed={0.1} />
              </div>
              <header className="sticky top-4 z-40 mx-auto flex h-14 w-[92svw] items-center justify-between rounded-full border bg-background/95 pr-3 pl-2 shadow-sm backdrop-blur-sm [corner-shape:squircle] supports-backdrop-filter:bg-background/50 md:max-w-2xl">
                <Link
                  to="/"
                  className="flex h-10 items-center rounded-full px-3 text-base font-semibold tracking-tight outline-none [corner-shape:squircle] hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
                >
                  kurato
                </Link>
                <ToggleTheme />
              </header>
              <main className="mx-auto w-full max-w-2xl flex-1 px-page">
                <Outlet />
              </main>
              <footer className="mx-auto mt-section w-full max-w-2xl px-page py-8 text-center text-caption text-balance">
                Beberapa link di sini adalah link affiliate. Saya bisa dapat komisi kalau kamu
                belanja lewat link ini, tanpa biaya tambahan untukmu.
              </footer>
            </div>
          )}
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  )
}
