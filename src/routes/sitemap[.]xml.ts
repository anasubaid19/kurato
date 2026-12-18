import { createFileRoute } from '@tanstack/react-router'
import { catalog } from '@/lib/catalog'
import { getDb } from '@/lib/db'
import { siteUrl } from '@/lib/site'

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: () => {
        const base = siteUrl()
        const slugs = catalog(getDb())
          .listCategories({ publicOnly: true })
          .map((category) => category.slug)
        const urls = ['', ...slugs.map((slug) => `/${slug}`)]
        const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
          .map((path) => `  <url><loc>${base}${path}</loc></url>`)
          .join('\n')}\n</urlset>\n`
        return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } })
      },
    },
  },
})
