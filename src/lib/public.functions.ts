import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { catalog } from './catalog'
import { getDb } from './db'

export const getHome = createServerFn({ method: 'GET' }).handler(() => {
  const c = catalog(getDb())
  const categories = c.listCategories({ publicOnly: true })
  return {
    categories,
    products: categories.flatMap((category) => c.listProducts(category.id, { publicOnly: true })),
  }
})

export const getCategoryPage = createServerFn({ method: 'GET' })
  .validator((slug: unknown) => String(slug))
  .handler(({ data: slug }) => {
    const c = catalog(getDb())
    const category = c.getCategoryBySlug(slug)
    if (!category?.count) throw notFound()
    return { category, products: c.listProducts(category.id, { publicOnly: true }) }
  })
