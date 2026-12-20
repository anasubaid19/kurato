import { afterAll, expect, test } from 'bun:test'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { deleteImage, imagePath, saveImage } from './images'

const dir = mkdtempSync(join(tmpdir(), 'kurato-images-'))
process.env.DATA_DIR = dir
afterAll(() => {
  delete process.env.DATA_DIR
  rmSync(dir, { recursive: true })
})

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4])

test('path traversal names are refused', () => {
  expect(imagePath('../kurato.db')).toBeNull()
})

test('svg is rejected', async () => {
  await expect(saveImage(new TextEncoder().encode('<svg onload=alert(1)>'))).rejects.toThrow(
    /JPG, PNG, atau WebP/,
  )
})

test('png is saved with a .png name and can be deleted', async () => {
  const name = await saveImage(PNG)
  expect(name).toEndWith('.png')
  const path = imagePath(name) as string
  expect(existsSync(path)).toBe(true)
  await deleteImage(name)
  expect(existsSync(path)).toBe(false)
})

test('over 5 MB is rejected', async () => {
  const big = new Uint8Array(5 * 1024 * 1024 + 1)
  big.set(PNG)
  await expect(saveImage(big)).rejects.toThrow(/5 MB/)
})

function bigPng(width: number, height: number): Uint8Array {
  const chunk = (type: string, data: Uint8Array) => {
    const body = new Uint8Array(4 + data.length)
    body.set(new TextEncoder().encode(type))
    body.set(data, 4)
    const out = new Uint8Array(12 + data.length)
    const view = new DataView(out.buffer)
    view.setUint32(0, data.length)
    out.set(body, 4)
    view.setUint32(8 + data.length, Bun.hash.crc32(body) >>> 0)
    return out
  }
  const header = new Uint8Array(13)
  const hv = new DataView(header.buffer)
  hv.setUint32(0, width)
  hv.setUint32(4, height)
  header.set([8, 0, 0, 0, 0], 8)
  const rows = new Uint8Array((width + 1) * height)
  for (let i = 0; i < rows.length; i++)
    rows[i] = i % (width + 1) === 0 ? 0 : Math.floor(Math.random() * 256)
  const parts = [
    PNG.slice(0, 8),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', new Uint8Array(0)),
  ]
  return Uint8Array.from(parts.flatMap((p) => [...p]))
}

test('large photos are shrunk to WebP within the max side', async () => {
  const source = bigPng(2000, 1000)
  const name = await saveImage(source)
  expect(name).toEndWith('.webp')
  const saved = Bun.file(imagePath(name) as string)
  expect(saved.size).toBeLessThan(source.length)
  const meta = await new Bun.Image(await saved.bytes()).metadata()
  expect(meta.width).toBe(800)
  expect(meta.height).toBe(400)
})

test('small photos are not enlarged', async () => {
  const name = await saveImage(bigPng(200, 100))
  const meta = await new Bun.Image(await Bun.file(imagePath(name) as string).bytes()).metadata()
  expect(meta.width).toBe(200)
})
