import { createHash } from 'node:crypto'

/**
 * Sidik pengunjung untuk menghitung klik unik: hash dari IP + browser + rahasia server.
 * IP mentah tidak disimpan. null kalau IP tidak diketahui, supaya klik tidak salah digabung.
 */
export function visitorId(headers: Headers): string | null {
  const ip = (headers.get('x-forwarded-for') ?? headers.get('x-real-ip') ?? '')
    .split(',')[0]
    ?.trim()
  if (!ip) return null
  const secret = process.env.BETTER_AUTH_SECRET ?? 'kurato'
  const ua = headers.get('user-agent') ?? ''
  return createHash('sha256').update(`${secret}|${ip}|${ua}`).digest('hex').slice(0, 16)
}
