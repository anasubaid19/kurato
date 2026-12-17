import { afterAll, expect, test } from 'bun:test'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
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
