import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { StatsView } from '@/components/admin/StatsView'
import { ToggleTheme } from '@/components/toggle-theme'
import { Button } from '@/components/ui/button'
import { getStats } from '@/lib/admin.functions'

export const Route = createFileRoute('/admin/statistik')({
  loader: async () => {
    const stats = await getStats()
    if (!stats) throw redirect({ to: '/admin/login' })
    return stats
  },
  head: () => ({ meta: [{ title: 'Statistik | kurato' }, { name: 'robots', content: 'noindex' }] }),
  component: Statistik,
})

function Statistik() {
  const stats = Route.useLoaderData()
  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-title">Statistik</h1>
        <div className="flex flex-wrap items-center gap-1">
          <ToggleTheme />
          <Button variant="ghost" render={<Link to="/admin" />}>
            Kembali ke daftar
          </Button>
        </div>
      </header>
      <StatsView stats={stats} />
    </main>
  )
}
