import { beforeEach, expect, test } from 'bun:test'
import { catalog } from './catalog'
import { openDb } from './db'

let c: ReturnType<typeof catalog>
beforeEach(() => {
  c = catalog(openDb(':memory:'))
})

const product = (categoryId: number, over = {}) =>
  c.createProduct({
    categoryId,
    name: 'Panci',
    url: 'https://s.shopee.co.id/a',
    image: null,
    active: true,
    ...over,
  })

test('slug from name', () => {
  expect(c.createCategory('Alat Dapur').slug).toBe('alat-dapur')
})

test('duplicate slug is rejected', () => {
  c.createCategory('Alat Dapur')
  expect(() => c.createCategory('alat dapur')).toThrow(/sudah ada/)
})

test.each(['Admin', 'api', 'img'])('reserved slug %s is rejected', (name) => {
  expect(() => c.createCategory(name)).toThrow(/tidak bisa dipakai/)
})

test('name without letters or digits is rejected', () => {
  expect(() => c.createCategory('!!!')).toThrow(/tidak bisa dipakai/)
})

test('rename keeps the slug', () => {
  const { id } = c.createCategory('Alat Dapur')
  c.updateCategory(id, 'Dapur')
  expect(c.getCategoryBySlug('alat-dapur')?.name).toBe('Dapur')
})

test('category with products cannot be deleted', () => {
  const { id } = c.createCategory('Dapur')
  product(id)
  expect(() => c.deleteCategory(id)).toThrow(/masih berisi/)
})

test('public list hides empty and all-inactive categories, counts active only', () => {
  c.createCategory('Kosong')
  const off = c.createCategory('Nonaktif')
  const on = c.createCategory('Dapur')
  product(off.id, { active: false })
  product(on.id)
  product(on.id, { active: false })
  expect(c.listCategories({ publicOnly: true }).map((x) => [x.slug, x.count])).toEqual([
    ['dapur', 1],
  ])
  expect(c.listCategories({ publicOnly: false })).toHaveLength(3)
  expect(c.listProducts(on.id, { publicOnly: true })).toHaveLength(1)
})

test('non-marketplace url is rejected', () => {
  const { id } = c.createCategory('Dapur')
  expect(() => product(id, { url: 'https://evil.com' })).toThrow(/Shopee atau Tokopedia/)
})

test('url is stored byte for byte', () => {
  const { id } = c.createCategory('Dapur')
  const url = 'https://s.shopee.co.id/a?utm=x&af=1'
  product(id, { url })
  expect(c.listProducts(id, { publicOnly: false })[0]?.url).toBe(url)
})

test('move swaps within the category and is a no-op at the edge', () => {
  const { id } = c.createCategory('Dapur')
  const other = c.createCategory('Kos')
  const a = product(id, { name: 'a' })
  product(other.id, { name: 'x' })
  const b = product(id, { name: 'b' })
  const names = () => c.listProducts(id, { publicOnly: false }).map((p) => p.name)
  c.move('product', b.id, -1)
  expect(names()).toEqual(['b', 'a'])
  c.move('product', b.id, -1)
  expect(names()).toEqual(['b', 'a'])
  c.move('product', a.id, 1)
  expect(names()).toEqual(['b', 'a'])
})

test('category stores a valid icon and rejects unknown ones', () => {
  const { id } = c.createCategory('Dapur', 'kitchen')
  expect(c.getCategoryBySlug('dapur')?.icon).toBe('kitchen')
  c.updateCategory(id, 'Dapur', 'coffee')
  expect(c.getCategoryBySlug('dapur')?.icon).toBe('coffee')
  expect(() => c.createCategory('Lain', 'nope')).toThrow(/Ikon/)
})

test('new products start with zero clicks and a creation time', () => {
  const { id } = c.createCategory('Dapur')
  const p = product(id)
  expect(p.clicks).toBe(0)
  expect(p.createdAt).toBeGreaterThan(0)
})

test('recordClick counts active products and returns the url', () => {
  const { id } = c.createCategory('Dapur')
  const p = product(id)
  expect(c.recordClick(p.id)).toBe('https://s.shopee.co.id/a')
  expect(c.recordClick(p.id)).toBe('https://s.shopee.co.id/a')
  expect(c.listProducts(id, { publicOnly: false })[0]?.clicks).toBe(2)
})

test('recordClick ignores hidden and missing products', () => {
  const { id } = c.createCategory('Dapur')
  const hidden = product(id, { active: false })
  expect(c.recordClick(hidden.id)).toBeNull()
  expect(c.recordClick(999)).toBeNull()
  expect(c.listProducts(id, { publicOnly: false })[0]?.clicks).toBe(0)
})

test('note and price are trimmed, optional and length limited', () => {
  const { id } = c.createCategory('Dapur')
  const p = product(id, { note: '  awet  ', price: '' })
  expect(p.note).toBe('awet')
  expect(p.price).toBeNull()
  expect(() => product(id, { note: 'x'.repeat(201) })).toThrow(/Catatan/)
  expect(() => product(id, { price: 'x'.repeat(41) })).toThrow(/Harga/)
})

test('changing the link clears the link check status', () => {
  const { id } = c.createCategory('Dapur')
  const p = product(id)
  c.setLinkStatus(p.id, 'broken')
  expect(c.listProducts(id, { publicOnly: false })[0]?.linkStatus).toBe('broken')
  c.updateProduct(p.id, { ...p, url: 'https://s.shopee.co.id/b' })
  expect(c.listProducts(id, { publicOnly: false })[0]?.linkStatus).toBeNull()
})

test('deleteCategory with products removes them and returns their images', () => {
  const { id } = c.createCategory('Dapur')
  product(id, { image: 'a.png' })
  product(id)
  expect(() => c.deleteCategory(id)).toThrow(/masih berisi/)
  expect(c.deleteCategory(id, { withProducts: true })).toEqual(['a.png'])
  expect(c.listCategories({ publicOnly: false })).toEqual([])
})

test('setOrder reorders exactly as given', () => {
  const { id } = c.createCategory('Dapur')
  const [a, b, d] = [product(id), product(id), product(id)] as [
    { id: number },
    { id: number },
    { id: number },
  ]
  c.setOrder('product', [d.id, a.id, b.id])
  expect(c.listProducts(id, { publicOnly: false }).map((p) => p.id)).toEqual([d.id, a.id, b.id])
})

test('setOrder rejects partial, duplicate and cross-category lists', () => {
  const one = c.createCategory('Satu')
  const two = c.createCategory('Dua')
  const a = product(one.id)
  const b = product(one.id)
  const x = product(two.id)
  expect(() => c.setOrder('product', [a.id])).toThrow()
  expect(() => c.setOrder('product', [a.id, a.id])).toThrow()
  expect(() => c.setOrder('product', [a.id, x.id])).toThrow()
  expect(() => c.setOrder('category', [one.id])).toThrow()
  c.setOrder('category', [two.id, one.id])
  expect(c.listCategories({ publicOnly: false }).map((cat) => cat.id)).toEqual([two.id, one.id])
  expect(b.id).toBeGreaterThan(a.id)
})

test('"go" is a reserved category slug', () => {
  expect(() => c.createCategory('go')).toThrow(/tidak bisa dipakai/)
})

test('recordClick logs each click with its time', () => {
  const { id } = c.createCategory('Dapur')
  const p = product(id)
  c.recordClick(p.id, 1_000)
  c.recordClick(p.id, 2_000)
  expect(c.stats(2_000).totals.clicks).toBe(2)
})

test('stats counts clicks per day in WIB and fills empty days', () => {
  const { id } = c.createCategory('Dapur')
  const p = product(id)
  // 2026-12-18 12:00 WIB = 05:00 UTC
  const now = Date.UTC(2026, 11, 18, 5, 0, 0) / 1000
  c.recordClick(p.id, now)
  c.recordClick(p.id, now - 3600)
  // 2026-12-17 23:30 WIB = 16:30 UTC, masih hari sebelumnya
  c.recordClick(p.id, Date.UTC(2026, 11, 17, 16, 30, 0) / 1000)
  // 40 hari lalu: di luar jendela 30 hari, tapi tetap masuk total
  c.recordClick(p.id, now - 40 * 86400)
  const stats = c.stats(now)
  expect(stats.daily).toHaveLength(30)
  expect(stats.daily.at(-1)).toEqual({ date: '2026-12-18', clicks: 2 })
  expect(stats.daily.at(-2)).toEqual({ date: '2026-12-17', clicks: 1 })
  expect(stats.daily.at(-3)?.clicks).toBe(0)
  expect(stats.totals).toMatchObject({ clicks: 4, clicks7: 3, clicks30: 3 })
})

test('stats ranks products and categories and summarizes link health', () => {
  const a = c.createCategory('A')
  const b = c.createCategory('B')
  const p1 = product(a.id, { name: 'Satu' })
  const p2 = product(b.id, { name: 'Dua' })
  const hidden = product(b.id, { name: 'Tiga', active: false })
  const now = 1_800_000_000
  c.recordClick(p2.id, now)
  c.recordClick(p2.id, now)
  c.recordClick(p1.id, now)
  c.setLinkStatus(p1.id, 'broken')
  c.setLinkStatus(p2.id, 'ok')
  const stats = c.stats(now)
  expect(stats.topProducts.map((p) => [p.name, p.clicks30])).toEqual([
    ['Dua', 2],
    ['Satu', 1],
  ])
  expect(stats.topCategories.map((x) => x.name)).toEqual(['B', 'A'])
  expect(stats.links).toMatchObject({ ok: 1, broken: 1, unknown: 0, unchecked: 1 })
  expect(stats.links.brokenList).toEqual([{ id: p1.id, name: 'Satu', category: 'A' }])
  expect(stats.links.lastCheckedAt).toBeGreaterThan(0)
  expect(stats.totals).toMatchObject({ categories: 2, products: 3, hidden: 1 })
  expect(hidden.active).toBe(false)
})

test('deleting a product removes its click log', () => {
  const { id } = c.createCategory('Dapur')
  const p = product(id)
  c.recordClick(p.id, 1_000)
  c.deleteProduct(p.id)
  expect(c.stats(1_000).totals.clicks).toBe(0)
  expect(c.stats(1_000).daily.every((d) => d.clicks === 0)).toBe(true)
})

test('recordClick counts the same visitor once per hour per product', () => {
  const { id } = c.createCategory('Dapur')
  const a = product(id)
  const b = product(id, { url: 'https://s.shopee.co.id/b' })
  const url = 'https://s.shopee.co.id/a'
  expect(c.recordClick(a.id, 10_000, 'v1')).toBe(url)
  expect(c.recordClick(a.id, 10_100, 'v1')).toBe(url)
  expect(c.recordClick(a.id, 10_200, 'v2')).toBe(url)
  expect(c.recordClick(b.id, 10_300, 'v1')).toBe('https://s.shopee.co.id/b')
  expect(c.recordClick(a.id, 10_000 + 3601, 'v1')).toBe(url)
  const clicks = (pid: number) =>
    c.listProducts(id, { publicOnly: false }).find((p) => p.id === pid)?.clicks
  expect(clicks(a.id)).toBe(3)
  expect(clicks(b.id)).toBe(1)
})

test('recordClick without a visitor always counts', () => {
  const { id } = c.createCategory('Dapur')
  const p = product(id)
  c.recordClick(p.id, 10_000, null)
  c.recordClick(p.id, 10_001, null)
  expect(c.listProducts(id, { publicOnly: false })[0]?.clicks).toBe(2)
})

test('recordClick stores the ref and stats groups clicks by source', () => {
  const { id } = c.createCategory('Dapur')
  const p = product(id)
  const now = 1_800_000_000
  c.recordClick(p.id, now - 10, null, 'ig')
  c.recordClick(p.id, now - 20, null, 'ig')
  c.recordClick(p.id, now - 30, null, 'wa')
  c.recordClick(p.id, now - 40, null, null)
  expect(c.stats(now).sources).toEqual([
    { ref: 'ig', clicks30: 2 },
    { ref: null, clicks30: 1 },
    { ref: 'wa', clicks30: 1 },
  ])
})
