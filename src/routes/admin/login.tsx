import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authClient } from '@/lib/auth-client'

export const Route = createFileRoute('/admin/login')({
  head: () => ({ meta: [{ title: 'Masuk — kurato' }, { name: 'robots', content: 'noindex' }] }),
  component: Login,
})

function Login() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    try {
      const { error } = await authClient.signIn.email({
        email: String(form.get('email')),
        password: String(form.get('password')),
      })
      if (!error) return void (await navigate({ to: '/admin', replace: true }))
      setError(
        error.status === 429
          ? 'Terlalu banyak percobaan. Coba lagi dalam satu menit.'
          : error.status === 401
            ? 'Email atau password salah'
            : 'Gagal masuk. Coba lagi.',
      )
    } catch {
      setError('Tidak bisa terhubung ke server. Coba lagi.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      <h1 className="font-display text-4xl italic">kurato</h1>
      <p className="mt-1 text-sm text-muted-foreground">Masuk untuk mengelola link.</p>
      <form onSubmit={submit} className="mt-8 grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? 'Sebentar…' : 'Masuk'}
        </Button>
      </form>
    </main>
  )
}
