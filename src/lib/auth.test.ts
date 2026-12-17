import { beforeAll, expect, test } from 'bun:test'
import { createAdmin, makeAuth } from './auth'
import { openDb } from './db'

process.env.BETTER_AUTH_SECRET ||= 'test-secret-that-is-long-enough-1234'
process.env.BETTER_AUTH_URL = 'http://localhost:3000'

const db = openDb(':memory:')
const auth = makeAuth(db)
const post = (path: string, body: object) =>
  auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
      body: JSON.stringify(body),
    }),
  )
const email = 'admin@example.com'
const password = 'correct-horse-battery'
const users = () => db.query<{ n: number }, []>('SELECT COUNT(*) AS n FROM user').get()?.n

beforeAll(() => createAdmin(db, email, password))

test('correct password signs in and sets a session cookie', async () => {
  const res = await post('/sign-in/email', { email, password })
  expect(res.status).toBe(200)
  expect(res.headers.get('set-cookie')).toContain('session_token')
})

test('wrong password is rejected', async () => {
  const res = await post('/sign-in/email', { email, password: 'wrong-password' })
  expect(res.status).toBe(401)
})

test('public sign-up is disabled', async () => {
  const res = await post('/sign-up/email', { email: 'x@example.com', password, name: 'x' })
  expect(res.status).toBe(400)
  expect(users()).toBe(1)
})

test('a second admin cannot be created', async () => {
  await expect(createAdmin(db, 'b@example.com', password)).rejects.toThrow(/sudah ada/)
})
