import { useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import type { Result } from '@/lib/admin.functions'

/** Jalankan aksi admin: refresh data bila sukses, ke halaman login bila sesi habis. */
export function useAction() {
  const router = useRouter()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function run(action: () => Promise<Result>): Promise<boolean> {
    setPending(true)
    setError('')
    try {
      const result = await action()
      if (result.ok) {
        await router.invalidate()
        return true
      }
      if (result.unauthorized) await navigate({ to: '/admin/login', replace: true })
      setError(result.error)
    } catch {
      setError('Tidak bisa terhubung ke server. Coba lagi.')
    } finally {
      setPending(false)
    }
    return false
  }

  return { run, error, pending }
}
