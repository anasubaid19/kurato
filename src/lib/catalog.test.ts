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
