import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ProductRow } from '@/components/product/ProductRow'
import { getCategoryPage } from '@/lib/public.functions'

export const Route = createFileRoute('/$slug')({
  loader: ({ params }) => getCategoryPage({ data: params.slug }),
  head: ({ loaderData }) => ({
    meta: loaderData ? [{ title: `${loaderData.category.name} — kurato` }] : [],
  }),
  component: CategoryPage,
})

function CategoryPage() {
  const { category, products } = Route.useLoaderData()
  return (
    <>
      <header className="pt-6 pb-8 sm:pt-12">
        <Link
          to="/"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm outline-none hover:text-brand focus-visible:ring-2 focus-visible:ring-ring"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-5" aria-hidden />
          Semua kategori
        </Link>
        <h1 className="mt-6 break-words font-display text-5xl italic leading-tight sm:text-6xl">
          {category.name}
        </h1>
        <p className="mt-3 hidden text-sm text-muted-foreground [@media(hover:none)]:block">
          Tahan nama barang untuk lihat foto. Tap untuk buka link.
        </p>
      </header>
      <ul className="border-t border-t-foreground">
        {products.map((product, i) => (
          <ProductRow key={product.id} product={product} index={i} />
        ))}
      </ul>
    </>
  )
}
