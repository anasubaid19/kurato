import { mkdirSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { UserError } from './catalog'
import { dataDir } from './db'

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const NAME = /^[0-9a-f-]{36}\.(jpg|png|webp)$/

function extensionOf(b: Uint8Array): 'jpg' | 'png' | 'webp' | null {
  const has = (at: number, sig: number[]) => sig.every((byte, i) => b[at + i] === byte)
  if (has(0, [0xff, 0xd8, 0xff])) return 'jpg'
  if (has(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png'
  if (has(0, [0x52, 0x49, 0x46, 0x46]) && has(8, [0x57, 0x45, 0x42, 0x50])) return 'webp'
  return null
}

export async function saveImage(bytes: Uint8Array): Promise<string> {
  if (bytes.length > MAX_IMAGE_BYTES) throw new UserError('Ukuran foto maksimal 5 MB.')
  const ext = extensionOf(bytes)
  if (!ext) throw new UserError('Foto harus JPG, PNG, atau WebP.')
  const dir = join(dataDir(), 'uploads')
  mkdirSync(dir, { recursive: true })
  const name = `${crypto.randomUUID()}.${ext}`
  await Bun.write(join(dir, name), bytes)
  return name
}

export function imagePath(name: string): string | null {
  return NAME.test(name) ? join(dataDir(), 'uploads', name) : null
}

export async function deleteImage(name: string): Promise<void> {
  const path = imagePath(name)
  if (path) await rm(path, { force: true })
}
