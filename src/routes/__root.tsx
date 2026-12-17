import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useRouterState,
} from '@tanstack/react-router'
import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'kurato' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  component: Root,
  notFoundComponent: () => (
    <div className="py-32">
      <h1 className="font-display text-4xl italic">Halaman tidak ditemukan</h1>
      <Link to="/" className="mt-4 inline-flex min-h-11 items-center underline">
        Kembali ke semua kategori
      </Link>
    </div>
  ),
})

function Root() {
  const isAdmin = useRouterState({ select: (s) => s.location.pathname.startsWith('/admin') })
  return (
    <html lang="id">
      <head>
        <HeadContent />
      </head>
      <body>
        {isAdmin ? (
          <Outlet />
        ) : (
          <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5">
            <main className="flex-1">
              <Outlet />
            </main>
            <footer className="mt-16 py-8 text-xs leading-relaxed text-muted-foreground">
              Beberapa link di sini adalah link affiliate. Saya bisa dapat komisi kalau kamu belanja
              lewat link ini, tanpa biaya tambahan untukmu.
            </footer>
          </div>
        )}
        <Scripts />
      </body>
    </html>
  )
}
