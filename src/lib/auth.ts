import type { Database } from 'bun:sqlite'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { betterAuth } from 'better-auth'
import { getMigrations } from 'better-auth/db/migration'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { getDb } from './db'

export function makeAuth(db: Database) {
  if (process.env.NODE_ENV === 'production' && !process.env.BETTER_AUTH_SECRET)
    throw new Error('BETTER_AUTH_SECRET wajib diisi di production.')
  return betterAuth({
    database: db,
    emailAndPassword: { enabled: true, disableSignUp: true },
    rateLimit: {
      enabled: true,
      customRules: { '/sign-in/email': { window: 60, max: 5 } },
    },
    advanced: { ipAddress: { ipAddressHeaders: ['x-forwarded-for'] } },
    plugins: [tanstackStartCookies()],
  })
}

let auth: Promise<ReturnType<typeof makeAuth>> | undefined
export function getAuth() {
  auth ??= (async () => {
    const instance = makeAuth(getDb())
    await (await getMigrations(instance.options)).runMigrations()
    return instance
  })()
  return auth
}

export async function getSession() {
  return (await getAuth()).api.getSession({ headers: getRequestHeaders() })
}

export async function hasAdminSession(headers: Headers): Promise<boolean> {
  if (!headers.get('cookie')) return false
  try {
    return Boolean(await (await getAuth()).api.getSession({ headers }))
  } catch {
    return false
  }
}

export async function requireAdmin(): Promise<void> {
  if (!(await getSession())) throw new Error('Unauthorized')
}

export async function createAdmin(db: Database, email: string, password: string): Promise<void> {
  const instance = makeAuth(db)
  await (await getMigrations(instance.options)).runMigrations()
  if (db.query('SELECT 1 FROM user').get()) throw new Error('Akun admin sudah ada.')
  const ctx = await instance.$context
  if (password.length < ctx.password.config.minPasswordLength)
    throw new Error(`Password minimal ${ctx.password.config.minPasswordLength} karakter.`)
  const hash = await ctx.password.hash(password)
  const user = await ctx.internalAdapter.createUser(
    { email: email.toLowerCase(), name: 'Admin', emailVerified: true },
    { method: 'admin' },
  )
  await ctx.internalAdapter.linkAccount({
    userId: user.id,
    providerId: 'credential',
    accountId: user.id,
    password: hash,
  })
}
