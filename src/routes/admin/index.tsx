import { createFileRoute, Link, redirect, useNavigate } from '@tanstack/react-router'
import { CategoryList } from '@/components/admin/CategoryList'
import { ToggleTheme } from '@/components/toggle-theme'
import { Button } from '@/components/ui/button'
import { getAdminData } from '@/lib/admin.functions'
import { authClient } from '@/lib/auth-client'

export const Route = createFileRoute('/admin/')({
  loader: async () => {
    const categories = await getAdminData()
    if (!categories) throw redirect({ to: '/admin/login' })
    return categories
  },
  head: () => ({ meta: [{ title: 'Admin | kurato' }, { name: 'robots', content: 'noindex' }] }),
  component: Admin,
})

function Admin() {
  const categories = Route.useLoaderData()
  const navigate = useNavigate()

  async function signOut() {
    await authClient.signOut()
    await navigate({ to: '/admin/login', replace: true })
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <header className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 sm:flex-nowrap">
        <h1 className="mr-auto text-title">kurato</h1>
        <ToggleTheme />
        <nav aria-label="Menu admin" className="flex basis-full items-center gap-1 sm:basis-auto">
          <Button variant="ghost" render={<Link to="/admin/statistik" />}>
            Statistik
          </Button>
          <Button variant="ghost" render={<a href="/" target="_blank" rel="noopener" />}>
            Lihat website
          </Button>
          <Button variant="ghost" onClick={signOut}>
            Keluar
          </Button>
        </nav>
      </header>
      <CategoryList categories={categories} />
    </main>
  )
}
