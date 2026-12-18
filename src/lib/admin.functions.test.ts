import type { Database } from 'bun:sqlite'
import { afterAll, beforeEach, expect, test } from 'bun:test'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  bulkAddHandler,
  checkLinksHandler,
  type Deps,
  removeCategoryHandler,
  removeProductHandler,
  reorderHandler,
  saveCategoryHandler,
  saveProductHandler,
  setOrderHandler,
} from './admin.handlers'
import { catalog } from './catalog'
import { openDb } from './db'

const dir = mkdtempSync(join(tmpdir(), 'kurato-admin-'))
const uploads = () => (existsSync(join(dir, 'uploads')) ? readdirSync(join(dir, 'uploads')) : [])
afterAll(() => {
  delete process.env.DATA_DIR
  rmSync(dir, { recursive: true })
})

let db: Database
let ok: Deps
let denied: Deps
let categoryId: number
beforeEach(() => {
  process.env.DATA_DIR = dir
  rmSync(join(dir, 'uploads'), { recursive: true, force: true })
  db = openDb(':memory:')
  ok = { db, requireAdmin: async () => {} }
  denied = {
    db,
    requireAdmin: async () => {
      throw new Error('Unauthorized')
    },
  }
  categoryId = catalog(db).createCategory('Dapur').id
})

const png = () =>
  new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1])], 'a.png')
function form(over: Record<string, string | File> = {}) {
  const f = new FormData()
  const fields = {
    categoryId: String(categoryId),
    name: 'Panci',
    url: 'https://s.shopee.co.id/a',
    active: 'true',
    ...over,
  }
  for (const [k, v] of Object.entries(fields)) f.set(k, v)
  return f
}
const snapshot = () => [
  db.query('SELECT * FROM category').all(),
  db.query('SELECT * FROM product').all(),
]

const calls: [string, (d: Deps) => Promise<void>][] = [
  ['saveProduct', (d) => saveProductHandler(d, form({ photo: png() }))],
  ['removeProduct', (d) => removeProductHandler(d, 1)],
  ['saveCategory', (d) => saveCategoryHandler(d, { name: 'Baru' })],
  ['removeCategory', (d) => removeCategoryHandler(d, { id: categoryId, withProducts: true })],
  ['reorder', (d) => reorderHandler(d, { table: 'category', id: categoryId, dir: 1 })],
  ['setOrder', (d) => setOrderHandler(d, { table: 'category', ids: [categoryId] })],
  [
    'bulkAdd',
    async (d) => void (await bulkAddHandler(d, { categoryId, text: 'https://shopee.co.id/a' })),
  ],
  ['checkLinks', async (d) => void (await checkLinksHandler(d))],
]

test.each(calls)('%s is refused without a session and changes nothing', async (_, call) => {
  const before = snapshot()
  await expect(call(denied)).rejects.toThrow('Unauthorized')
  expect(snapshot()).toEqual(before)
  expect(uploads()).toEqual([])
})

test('replacing the photo deletes the old file', async () => {
  await saveProductHandler(ok, form({ photo: png() }))
  const [old] = uploads()
  await saveProductHandler(ok, form({ id: '1', photo: png() }))
  expect(uploads()).toHaveLength(1)
  expect(uploads()).not.toContain(old)
})

test('editing without a new photo keeps the old one', async () => {
  await saveProductHandler(ok, form({ photo: png() }))
  const before = uploads()
  await saveProductHandler(ok, form({ id: '1', name: 'Wajan' }))
  expect(uploads()).toEqual(before)
  expect(catalog(db).listProducts(categoryId, { publicOnly: false })[0]?.image).toBe(
    before[0] as string,
  )
})

test('removePhoto clears the column and the file', async () => {
  await saveProductHandler(ok, form({ photo: png() }))
  await saveProductHandler(ok, form({ id: '1', removePhoto: 'true' }))
  expect(uploads()).toEqual([])
  expect(catalog(db).listProducts(categoryId, { publicOnly: false })[0]?.image).toBeNull()
})

test('removing a product deletes its photo', async () => {
  await saveProductHandler(ok, form({ photo: png() }))
  await removeProductHandler(ok, 1)
  expect(uploads()).toEqual([])
})

test('a failed save leaves no orphan file', async () => {
  await expect(
    saveProductHandler(ok, form({ photo: png(), url: 'https://evil.com' })),
  ).rejects.toThrow(/Shopee atau Tokopedia/)
  expect(uploads()).toEqual([])
})

const SHOPEE = 'https://s.shopee.co.id/'
const fakeScrape = (async (url: string) =>
  url.endsWith('bad')
    ? { title: null, image: null }
    : { title: `Barang ${url.slice(-1)}`, image: null }) as typeof import('./scrape').scrapeProduct

test('bulkAdd adds scraped products, skips known links, reports failures', async () => {
  catalog(db).createProduct({
    categoryId,
    name: 'Ada',
    url: `${SHOPEE}a`,
    image: null,
    active: true,
  })
  const text = `${SHOPEE}a\n${SHOPEE}b ${SHOPEE}c\n${SHOPEE}bad\nhttps://evil.com/x`
  const result = await bulkAddHandler(ok, { categoryId, text }, fakeScrape)
  expect(result.added).toBe(2)
  expect(result.skipped).toBe(1)
  expect(result.failed).toEqual([`${SHOPEE}bad`])
  expect(result.invalid).toEqual(['https://evil.com/x'])
  const names = catalog(db)
    .listProducts(categoryId, { publicOnly: false })
    .map((p) => p.name)
  expect(names).toEqual(['Ada', 'Barang b', 'Barang c'])
})

test('bulkAdd rejects empty input and more than 20 links', async () => {
  await expect(
    bulkAddHandler(ok, { categoryId, text: 'tidak ada link' }, fakeScrape),
  ).rejects.toThrow(/Tidak ada link/)
  const many = Array.from({ length: 21 }, (_, i) => `${SHOPEE}${i}`).join('\n')
  await expect(bulkAddHandler(ok, { categoryId, text: many }, fakeScrape)).rejects.toThrow(
    /Maksimal/,
  )
})

test('checkLinks stores a status for every product', async () => {
  const c = catalog(db)
  const a = c.createProduct({ categoryId, name: 'A', url: `${SHOPEE}a`, image: null, active: true })
  c.createProduct({ categoryId, name: 'B', url: `${SHOPEE}b`, image: null, active: true })
  const result = await checkLinksHandler(ok, async (url) => (url.endsWith('a') ? 'broken' : 'ok'))
  expect(result).toEqual({ active: 1, broken: 1, unknown: 0 })
  const statuses = c.listProducts(categoryId, { publicOnly: false }).map((p) => p.linkStatus)
  expect(statuses).toEqual(['broken', 'ok'])
  expect(a.id).toBeGreaterThan(0)
})

test('setOrder handler reorders products', async () => {
  const c = catalog(db)
  const mk = (n: string) =>
    c.createProduct({ categoryId, name: n, url: `${SHOPEE}${n}`, image: null, active: true })
  const [a, b] = [mk('a'), mk('b')]
  await setOrderHandler(ok, { table: 'product', ids: [b.id, a.id] })
  expect(c.listProducts(categoryId, { publicOnly: false }).map((p) => p.name)).toEqual(['b', 'a'])
})
