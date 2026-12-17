import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { authClient } from '@/lib/auth-client'

export const Route = createFileRoute('/admin/login')({
  head: () => ({ meta: [{ title: 'Masuk | kurato' }, { name: 'robots', content: 'noindex' }] }),
  component: Login,
})

function Login() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const password = useRef<HTMLInputElement>(null)

  // Tombol submit nonaktif selama loading, jadi fokus jatuh ke body. Kembalikan setelah gagal.
  useEffect(() => {
    if (error && !pending) password.current?.focus()
  }, [error, pending])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    setInvalid(false)
    try {
      const { error } = await authClient.signIn.email({
        email: String(form.get('email')),
        password: String(form.get('password')),
      })
      if (!error) return void (await navigate({ to: '/admin', replace: true }))
      setInvalid(error.status === 401)
      setError(
        error.status === 429
          ? 'Terlalu banyak percobaan. Coba lagi dalam satu menit.'
          : error.status === 401
            ? 'Email atau password salah. Cek lagi, lalu coba masuk.'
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
      <div className="rounded-4xl bg-card p-6 text-card-foreground shadow-md ring-1 ring-foreground/5 dark:ring-foreground/10">
        <h1 className="text-title">kurato</h1>
        <p className="mt-1 text-lead text-muted-foreground">Masuk untuk mengelola link.</p>
        <form onSubmit={submit} className="mt-6">
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                aria-invalid={invalid}
                aria-describedby={error ? 'login-error' : undefined}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input
                ref={password}
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={invalid}
                aria-describedby={error ? 'login-error' : undefined}
                required
              />
            </Field>
            {error && <FieldError id="login-error">{error}</FieldError>}
            <Button type="submit" size="lg" isLoading={pending}>
              Masuk
            </Button>
          </FieldGroup>
        </form>
      </div>
    </main>
  )
}
