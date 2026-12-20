import { ArrowLeft01Icon, ArrowUpRight01Icon, Image01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ShareButton } from '@/components/product/ShareButton'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ogImageMeta } from '@/lib/og'
import { getProductPage } from '@/lib/public.functions'
import { goHref } from '@/lib/ref'

const LABEL = { shopee: 'Shopee', tokopedia: 'Tokopedia' }

export const Route = createFileRoute('/p/$id')({
  loader: ({ params }) => getProductPage({ data: params.id }),
  head: ({ loaderData }) => {
    if (!loaderData) return {}
    const { product, category, origin } = loaderData
    const title = `${product.name} | kurato`
    const description =
      [product.price, product.note].filter(Boolean).join(' · ') ||
      `Pilihan di kategori ${category.name} dari Shopee dan Tokopedia.`
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        ...(origin
          ? [
              { property: 'og:url', content: `${origin}/p/${product.id}` },
              ...ogImageMeta(origin, product.image),
              { name: 'twitter:card', content: 'summary_large_image' },
            ]
          : []),
      ],
    }
  },
  component: ProductPage,
})

function ProductPage() {
  const { product, category } = Route.useLoaderData()
  const { ref } = Route.useSearch()
  const { marketplace } = product
  return (
    <>
      <header className="pt-16 pb-6">
        <Button
          variant="ghost"
          size="lg"
          className="-ml-3"
          render={<Link to="/$slug" params={{ slug: category.slug }} />}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} aria-hidden />
          {category.name}
        </Button>
      </header>
      <article className="grid gap-6">
        {product.image ? (
          <img
            src={`/img/${product.image}`}
            alt=""
            width={800}
            height={800}
            fetchPriority="high"
            className="aspect-square w-full rounded-3xl bg-muted object-cover"
          />
        ) : (
          <div className="grid aspect-square w-full place-items-center rounded-3xl bg-muted text-muted-foreground">
            <span className="grid justify-items-center gap-2 text-sm">
              <HugeiconsIcon icon={Image01Icon} className="size-12" aria-hidden />
              Belum ada foto
            </span>
          </div>
        )}
        <div className="grid gap-3">
          <h1 className="text-display break-words text-balance">{product.name}</h1>
          <div className="flex flex-wrap items-center gap-2">
            {marketplace && <Badge variant="secondary">{LABEL[marketplace]}</Badge>}
            {product.price && (
              <span className="text-label tabular-nums text-muted-foreground">{product.price}</span>
            )}
          </div>
          {product.note && (
            <p className="text-lead text-pretty break-words text-muted-foreground">
              {product.note}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="lg"
            render={
              <a href={goHref(product.id, ref)} target="_blank" rel="sponsored noopener">
                {marketplace ? `Buka di ${LABEL[marketplace]}` : 'Buka link'}
                <HugeiconsIcon icon={ArrowUpRight01Icon} strokeWidth={2} aria-hidden />
              </a>
            }
          />
          <ShareButton title={`${product.name} | kurato`} />
        </div>
      </article>
    </>
  )
}
