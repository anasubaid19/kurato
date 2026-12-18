import { createFileRoute } from '@tanstack/react-router'
import { catalog } from '@/lib/catalog'
import { getDb } from '@/lib/db'
import { marketplaceOf } from '@/lib/link'

// Crawler pratinjau dan mesin pencari tidak dihitung sebagai klik pengunjung.
const BOT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|go-http/i

export const Route = createFileRoute('/go/$id')({
  server: {
    handlers: {
      GET: ({ params, request }) => {
        const id = Number(params.id)
        if (!Number.isSafeInteger(id)) return new Response('Not found', { status: 404 })
        const c = catalog(getDb())
        const counted = !BOT.test(request.headers.get('user-agent') ?? '')
        const url = counted ? c.recordClick(id) : c.productUrl(id)
        if (!url || !marketplaceOf(url)) return new Response('Not found', { status: 404 })
        return new Response(null, {
          status: 302,
          headers: {
            location: url,
            'cache-control': 'no-store',
            'x-robots-tag': 'noindex, nofollow',
            'referrer-policy': 'no-referrer',
          },
        })
      },
    },
  },
})
