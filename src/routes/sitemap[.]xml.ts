import { createFileRoute } from '@tanstack/react-router'
import { catalog } from '@/lib/catalog'
import { getDb } from '@/lib/db'
import { siteUrl } from '@/lib/site'

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: () => {
        const base = siteUrl()
        const c = catalog(getDb())
        const categories = c.listCategories({ publicOnly: true })
        const products = categories.flatMap((category) =>
          c.listProducts(category.id, { publicOnly: true }),
        )
        const urls = [
          '',
          ...categories.map((category) => `/${category.slug}`),
          ...products.map((product) => `/p/${product.id}`),
        ]
        const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
          .map((path) => `  <url><loc>${base}${path}</loc></url>`)
          .join('\n')}\n</urlset>\n`
        return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } })
      },
    },
  },
})
