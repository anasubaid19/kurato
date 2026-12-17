import { $ } from 'bun'
import { createAdmin } from '../src/lib/auth'
import { getDb } from '../src/lib/db'

const email = prompt('Email admin:')?.trim()
if (!email) {
  console.error('Email wajib diisi.')
  process.exit(1)
}

const tty = process.stdin.isTTY
if (tty) await $`stty -echo < /dev/tty`
let password: string | null
try {
  password = prompt('Password (minimal 8 karakter):')
} finally {
  if (tty) await $`stty echo < /dev/tty`
  console.log()
}

try {
  await createAdmin(getDb(), email, password ?? '')
  console.log(`Akun admin ${email} dibuat.`)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
