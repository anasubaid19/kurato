import { createFileRoute, Link } from '@tanstack/react-router'
import { getCategories } from '@/lib/public.functions'

export const Route = createFileRoute('/')({
  loader: () => getCategories(),
  component: Home,
})

function Home() {
  const categories = Route.useLoaderData()
  return (
    <>
      <header className="pt-16 pb-12 sm:pt-24">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brand">
          Daftar pilihan
        </p>
        <h1 className="mt-3 font-display text-7xl italic leading-none tracking-tight sm:text-8xl">
          kurato
        </h1>
        <p className="mt-5 max-w-[30ch] text-balance text-muted-foreground">
          Barang-barang dari Shopee dan Tokopedia yang sudah dipilihkan, per kategori.
        </p>
      </header>
      {categories.length === 0 ? (
        <p className="border-y py-10 text-muted-foreground">
          Belum ada link. Mampir lagi nanti ya.
        </p>
      ) : (
        <nav aria-label="Kategori">
          <ul className="border-t border-t-foreground">
            {categories.map((category, i) => (
              <li key={category.id} className="reveal" style={{ animationDelay: `${i * 55}ms` }}>
                <Link
                  to="/$slug"
                  params={{ slug: category.slug }}
                  className="group flex min-h-16 items-baseline gap-3 border-b py-5 outline-none transition-colors hover:text-brand focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="min-w-0 break-words font-display text-2xl sm:text-3xl">
                    {category.name}
                  </span>
                  <span className="min-w-6 flex-1 border-b border-dotted border-current opacity-30" />
                  <span className="text-sm tabular-nums">
                    {String(category.count).padStart(2, '0')}
                    <span className="sr-only"> produk</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  )
}
