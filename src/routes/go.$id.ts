import { createFileRoute } from '@tanstack/react-router'
import { hasAdminSession } from '@/lib/auth'
import { catalog } from '@/lib/catalog'
import { getDb } from '@/lib/db'
import { marketplaceOf } from '@/lib/link'
import { cleanRef } from '@/lib/ref'
import { visitorId } from '@/lib/visitor'

// Crawler pratinjau dan mesin pencari tidak dihitung sebagai klik pengunjung.
const BOT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|go-http/i

export const Route = createFileRoute('/go/$id')({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const id = Number(params.id)
        if (!Number.isSafeInteger(id)) return new Response('Not found', { status: 404 })
        const c = catalog(getDb())
        // Admin yang sedang login (mengecek tampilan web) juga tidak dihitung.
        const counted =
          !BOT.test(request.headers.get('user-agent') ?? '') &&
          !(await hasAdminSession(request.headers))
        const url = counted
          ? c.recordClick(
              id,
              undefined,
              visitorId(request.headers),
              cleanRef(new URL(request.url).searchParams.get('ref')),
            )
          : c.productUrl(id)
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
