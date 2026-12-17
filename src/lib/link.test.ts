import { expect, test } from 'bun:test'
import { extractUrl, marketplaceOf } from './link'

test.each([
  ['https://shopee.co.id/x-i.1.2?af=1', 'shopee'],
  ['https://s.shopee.co.id/abc', 'shopee'],
  ['https://id.shp.ee/abc', 'shopee'],
  ['https://www.tokopedia.com/toko/barang', 'tokopedia'],
  ['https://tk.tokopedia.com/abc', 'tokopedia'],
  ['https://shopee.co.id.evil.com/x', null],
  ['https://evilshopee.co.id/x', null],
  ['https://shopee.co.id@evil.com/x', null],
  ['https://shopee.co.id:8443/x', null],
  ['http://shopee.co.id/x', null],
  ['javascript:alert(1)', null],
] as const)('%s -> %p', (url, expected) => expect(marketplaceOf(url)).toBe(expected))

test('extracts url from share text', () => {
  expect(extractUrl('Cek ini! https://s.shopee.co.id/abc?x=1 murah')).toBe(
    'https://s.shopee.co.id/abc?x=1',
  )
  expect(extractUrl('tidak ada link')).toBeNull()
})
