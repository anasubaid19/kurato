import { createFileRoute } from '@tanstack/react-router'
import { imagePath } from '@/lib/images'

export const Route = createFileRoute('/img/$name')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = imagePath(params.name)
        const file = path ? Bun.file(path) : null
        if (!file || !(await file.exists())) return new Response('Not found', { status: 404 })
        return new Response(file, {
          headers: {
            'content-type': file.type,
            'cache-control': 'public, max-age=31536000, immutable',
            'x-content-type-options': 'nosniff',
          },
        })
      },
    },
  },
})
