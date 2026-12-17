import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ProductRow } from '@/components/product/ProductRow'
import { Button } from '@/components/ui/button'
import { iconFor } from '@/lib/category-icons'
import { getCategoryPage } from '@/lib/public.functions'

export const Route = createFileRoute('/$slug')({
  loader: ({ params }) => getCategoryPage({ data: params.slug }),
  head: ({ loaderData }) => ({
    meta: loaderData ? [{ title: `${loaderData.category.name} | kurato` }] : [],
  }),
  component: CategoryPage,
})

function CategoryPage() {
  const { category, products } = Route.useLoaderData()
  return (
    <>
      <header className="pt-16 pb-8">
        <Button variant="ghost" size="lg" className="-ml-3" render={<Link to="/" />}>
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} aria-hidden />
          Semua kategori
        </Button>
        <div className="mt-4 flex items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-muted">
            <HugeiconsIcon
              icon={iconFor(category.icon)}
              strokeWidth={2}
              className="size-7"
              aria-hidden
            />
          </span>
          <h1 className="min-w-0 text-display break-words">{category.name}</h1>
        </div>
        <p className="mt-3 hidden text-lead text-pretty text-muted-foreground [@media(hover:none)]:block">
          Tap untuk buka link, tahan untuk lihat foto.
        </p>
      </header>
      <ul className="flex flex-col gap-2.5">
        {products.map((product, i) => (
          <ProductRow key={product.id} product={product} index={i} />
        ))}
      </ul>
    </>
  )
}
