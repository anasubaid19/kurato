import { createRouter, type ErrorComponentProps, useRouter } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { routeTree } from './routeTree.gen'

function LoadError({ reset }: ErrorComponentProps) {
  const router = useRouter()
  return (
    <div role="alert" className="px-6 py-32 text-center">
      <h1 className="text-title">Halaman gagal dimuat</h1>
      <p className="mt-2 text-lead text-muted-foreground">Cek koneksi, lalu coba lagi.</p>
      <Button
        className="mt-6"
        size="lg"
        onClick={() => {
          reset()
          router.invalidate()
        }}
      >
        Coba lagi
      </Button>
    </div>
  )
}

export function getRouter() {
  return createRouter({ routeTree, scrollRestoration: true, defaultErrorComponent: LoadError })
}
