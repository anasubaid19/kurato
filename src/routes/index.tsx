import { ArrowRight02Icon, Link04Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Item, ItemActions, ItemContent, ItemTitle } from '@/components/ui/item'
import { getCategories } from '@/lib/public.functions'

export const Route = createFileRoute('/')({
  loader: () => getCategories(),
  component: Home,
})

function Home() {
  const categories = Route.useLoaderData()
  return (
    <>
      <header className="flex flex-col items-center gap-5 pt-24 pb-12 text-center">
        <p className="reveal rounded-lg border bg-card px-2.5 py-1 text-mono shadow-xs">
          DAFTAR PILIHAN
        </p>
        <h1 className="reveal text-display" style={{ animationDelay: '100ms' }}>
          kurato
        </h1>
        <p
          className="reveal max-w-[34ch] text-lead text-balance text-muted-foreground"
          style={{ animationDelay: '200ms' }}
        >
          Barang-barang dari Shopee dan Tokopedia yang sudah dipilihkan, per kategori.
        </p>
      </header>
      {categories.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HugeiconsIcon icon={Link04Icon} strokeWidth={2} />
            </EmptyMedia>
            <EmptyTitle>Belum ada link</EmptyTitle>
            <EmptyDescription>Mampir lagi nanti ya.</EmptyDescription>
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
                  <ItemContent className="min-w-0">
                    <ItemTitle className="line-clamp-none text-label break-words">
                      {category.name}
                    </ItemTitle>
                  </ItemContent>
                  <ItemActions>
                    <Badge variant="secondary" className="tabular-nums">
                      {category.count}
                      <span className="sr-only"> produk</span>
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
