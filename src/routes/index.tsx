import { ArrowRight02Icon, Link04Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { ProductRow } from '@/components/product/ProductRow'
import { SearchInput } from '@/components/product/SearchInput'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from '@/components/ui/item'
import { iconFor } from '@/lib/category-icons'
import { ogFallbackMeta } from '@/lib/og'
import { getHome } from '@/lib/public.functions'
import { searchProducts } from '@/lib/search'

export const Route = createFileRoute('/')({
  loader: () => getHome(),
  head: ({ loaderData }) => ({
    meta: loaderData?.origin ? ogFallbackMeta(loaderData.origin) : [],
  }),
  component: Home,
})

function Home() {
  const { categories, products } = Route.useLoaderData()
  const [query, setQuery] = useState('')
  const searching = query.trim() !== ''
  const results = searchProducts(products, categories, query)
  return (
    <>
      <header className="flex flex-col items-center gap-5 pt-24 pb-12 text-center">
        <p className="reveal rounded-lg border bg-card px-2.5 py-1 text-mono uppercase tracking-[0.05em] shadow-xs">
          Daftar pilihan
        </p>
        <div className="reveal flex flex-col items-start" style={{ animationDelay: '100ms' }}>
          <h1 className="text-display">kurato</h1>
          <p lang="ja" className="font-kana text-sm text-muted-foreground">
            クアト
          </p>
        </div>
        <p
          className="reveal max-w-[34ch] text-lead text-balance text-muted-foreground"
          style={{ animationDelay: '200ms' }}
        >
          Barang dari Shopee dan Tokopedia yang sudah saya pilihkan, disusun per kategori.
        </p>
      </header>
      {categories.length > 0 && (
        <div className="reveal mb-4" style={{ animationDelay: '250ms' }}>
          <SearchInput value={query} onChange={setQuery} />
          <p role="status" className="sr-only">
            {searching ? `${results.length} barang ditemukan` : ''}
          </p>
        </div>
      )}
      {searching && categories.length > 0 ? (
        results.length > 0 ? (
          <ul aria-label="Hasil pencarian" className="flex flex-col gap-2.5">
            {results.map((product, i) => (
              <ProductRow key={product.id} product={product} index={i} />
            ))}
          </ul>
        ) : (
          <Empty className="border bg-card">
            <EmptyHeader>
              <EmptyTitle className="w-full min-w-0 [overflow-wrap:anywhere]">
                Tidak ada hasil untuk “{query.trim()}”
              </EmptyTitle>
              <EmptyDescription>Coba kata lain, atau lihat per kategori.</EmptyDescription>
            </EmptyHeader>
            <Button variant="outline" onClick={() => setQuery('')}>
              Lihat semua kategori
            </Button>
          </Empty>
        )
      ) : categories.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HugeiconsIcon icon={Link04Icon} strokeWidth={2} />
            </EmptyMedia>
            <EmptyTitle>Belum ada barang</EmptyTitle>
            <EmptyDescription>Masih saya siapkan. Mampir lagi nanti, ya.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <nav aria-label="Kategori">
          <ul className="flex flex-col gap-2.5">
            {categories.map((category, i) => (
              <li
                key={category.id}
                className="reveal"
                style={{ animationDelay: `${Math.min(300 + i * 100, 700)}ms` }}
              >
                <Item
                  variant="outline"
                  className="min-h-16 bg-card shadow-xs"
                  render={<Link to="/$slug" params={{ slug: category.slug }} />}
                >
                  <ItemMedia
                    variant="icon"
                    className="size-10 rounded-xl bg-muted text-foreground [&_svg:not([class*='size-'])]:size-5"
                  >
                    <HugeiconsIcon icon={iconFor(category.icon)} strokeWidth={2} aria-hidden />
                  </ItemMedia>
                  <ItemContent className="min-w-0">
                    <ItemTitle className="line-clamp-none text-label break-words">
                      {category.name}
                    </ItemTitle>
                  </ItemContent>
                  <ItemActions>
                    <Badge variant="secondary" className="tabular-nums">
                      {category.count}
                      <span className="sr-only"> barang</span>
                    </Badge>
                    <HugeiconsIcon
                      icon={ArrowRight02Icon}
                      strokeWidth={2}
                      className="size-4 text-muted-foreground transition-transform duration-fast group-hover/item:translate-x-0.5"
                      aria-hidden
                    />
                  </ItemActions>
                </Item>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  )
}
