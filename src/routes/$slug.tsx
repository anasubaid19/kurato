import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ProductRow } from '@/components/product/ProductRow'
import { Button } from '@/components/ui/button'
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
        <h1 className="mt-4 text-display break-words">{category.name}</h1>
        <p className="mt-3 hidden text-lead text-muted-foreground [@media(hover:none)]:block">
          Tahan nama barang untuk lihat foto. Tap untuk buka link.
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
