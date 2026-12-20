import { expect, test } from 'bun:test'
import { catalog } from './catalog'
import { openDb } from './db'
import { runLinkCheckIfDue } from './link-monitor'

const DAY = 24 * 60 * 60

function setup() {
  const db = openDb(':memory:')
  const c = catalog(db)
  const { id } = c.createCategory('Dapur')
  const make = (url: string) =>
    c.createProduct({ categoryId: id, name: url, url, image: null, active: true })
  return { db, c, categoryId: id, make }
}

test('a link that is broken in two scheduled checks gets hidden', async () => {
  const { db, c, categoryId, make } = setup()
  const bad = make('https://s.shopee.co.id/bad')
  const good = make('https://s.shopee.co.id/good')
  const check = async (url: string) => (url.endsWith('bad') ? ('broken' as const) : ('ok' as const))
  const t0 = Math.floor(Date.now() / 1000)

  expect(await runLinkCheckIfDue(db, t0, check)).toBe(true)
  expect(c.listProducts(categoryId, { publicOnly: true })).toHaveLength(2)

  db.run('UPDATE product SET checked_at = checked_at - ?', [2 * DAY])
  expect(await runLinkCheckIfDue(db, t0, check)).toBe(true)
  const visible = c.listProducts(categoryId, { publicOnly: true })
  expect(visible.map((p) => p.id)).toEqual([good.id])
  expect(c.getProduct(bad.id, { publicOnly: false })?.active).toBe(false)
})

test('does not run again within a day', async () => {
  const { db, make } = setup()
  make('https://s.shopee.co.id/a')
  const check = async () => 'ok' as const
  const now = Math.floor(Date.now() / 1000)
  expect(await runLinkCheckIfDue(db, now, check)).toBe(true)
  expect(await runLinkCheckIfDue(db, now + 3600, check)).toBe(false)
})

test('one broken check, an unknown, or a manual check never hides a product', async () => {
  const { c, categoryId, make } = setup()
  const p = make('https://s.shopee.co.id/a')
  c.setLinkStatus(p.id, 'broken')
  c.setLinkStatus(p.id, 'broken')
  c.setLinkStatus(p.id, 'broken', { track: true })
  expect(c.hideBroken()).toEqual([])
  c.setLinkStatus(p.id, 'unknown', { track: true })
  c.setLinkStatus(p.id, 'broken', { track: true })
  expect(c.hideBroken()).toEqual([])
  expect(c.listProducts(categoryId, { publicOnly: true })).toHaveLength(1)
})
