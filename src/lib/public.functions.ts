import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { catalog, type Product } from './catalog'
import { getDb } from './db'
import { type Marketplace, marketplaceOf } from './link'
import { siteUrl } from './site'

/** Bentuk barang yang dikirim ke pengunjung: tanpa url asli, jumlah klik, atau status cek link. */
export type PublicProduct = Pick<
  Product,
  'id' | 'categoryId' | 'name' | 'image' | 'note' | 'price' | 'createdAt'
> & { marketplace: Marketplace | null }

const toPublic = (p: Product): PublicProduct => ({
  id: p.id,
  categoryId: p.categoryId,
  name: p.name,
  image: p.image,
  note: p.note,
  price: p.price,
  createdAt: p.createdAt,
  marketplace: marketplaceOf(p.url),
})

export const getHome = createServerFn({ method: 'GET' }).handler(() => {
  const c = catalog(getDb())
  const categories = c.listCategories({ publicOnly: true })
  return {
    categories,
    products: categories.flatMap((category) =>
      c.listProducts(category.id, { publicOnly: true }).map(toPublic),
    ),
    origin: siteUrl(),
  }
})

export const getCategoryPage = createServerFn({ method: 'GET' })
  .validator((slug: unknown) => String(slug))
  .handler(({ data: slug }) => {
    const c = catalog(getDb())
    const category = c.getCategoryBySlug(slug)
    if (!category?.count) throw notFound()
    const products = c.listProducts(category.id, { publicOnly: true }).map(toPublic)
    const cover = products.find((p) => p.image)?.image ?? null
    return { category, products, cover, origin: siteUrl() }
  })

export const getProductPage = createServerFn({ method: 'GET' })
  .validator((id: unknown) => Number(id))
  .handler(({ data: id }) => {
    const c = catalog(getDb())
    const product = Number.isSafeInteger(id) ? c.getProduct(id, { publicOnly: true }) : null
    const category = product
      ? c.listCategories({ publicOnly: true }).find((cat) => cat.id === product.categoryId)
      : null
    if (!product || !category) throw notFound()
    return { product: toPublic(product), category, origin: siteUrl() }
  })

/** Alamat situs untuk tag meta absolut (og:image dan og:url harus berupa URL penuh). */
export const getOrigin = createServerFn({ method: 'GET' }).handler(() => siteUrl())
