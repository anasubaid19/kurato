import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { CategoryList } from '@/components/admin/CategoryList'
import { Button } from '@/components/ui/button'
import { getAdminData } from '@/lib/admin.functions'
import { authClient } from '@/lib/auth-client'

export const Route = createFileRoute('/admin/')({
  loader: async () => {
    const categories = await getAdminData()
    if (!categories) throw redirect({ to: '/admin/login' })
    return categories
  },
  head: () => ({ meta: [{ title: 'Admin — kurato' }, { name: 'robots', content: 'noindex' }] }),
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
      <header className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-3xl italic">kurato</h1>
        <div className="flex gap-1">
          <Button variant="ghost" asChild>
            <a href="/" target="_blank" rel="noopener">
              Lihat situs
            </a>
          </Button>
          <Button variant="ghost" onClick={signOut}>
            Keluar
          </Button>
        </div>
      </header>
      <CategoryList categories={categories} />
    </main>
  )
}
