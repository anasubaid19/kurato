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

/** Sisi terpanjang foto yang disimpan; cukup tajam untuk layar HP 2x. */
export const MAX_IMAGE_SIDE = 800

const MAX_IMAGE_PIXELS = 40_000_000

/** Perkecil dan ubah ke WebP. Kalau gagal atau hasilnya lebih besar, pakai berkas asli. */
async function optimize(bytes: Uint8Array): Promise<Uint8Array> {
  try {
    const out = await new Bun.Image(bytes, { maxPixels: MAX_IMAGE_PIXELS })
      .resize(MAX_IMAGE_SIDE, MAX_IMAGE_SIDE, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .bytes()
    return out.length < bytes.length ? out : bytes
  } catch {
    return bytes
  }
}

export async function saveImage(input: Uint8Array): Promise<string> {
  if (input.length > MAX_IMAGE_BYTES) throw new UserError('Ukuran foto maksimal 5 MB.')
  if (!extensionOf(input)) throw new UserError('Foto harus JPG, PNG, atau WebP.')
  const bytes = await optimize(input)
  const ext = extensionOf(bytes) as 'jpg' | 'png' | 'webp'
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
