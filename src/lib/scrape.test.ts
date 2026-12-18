import { expect, test } from 'bun:test'
import { checkLink, scrapeProduct } from './scrape'

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1])
const html = (image: string) =>
  `<html><head><meta property="og:title" content="Panci &amp; Tutup"><meta property="og:image" content="${image}"></head></html>`

function fake(routes: Record<string, () => Response>) {
  const calls: string[] = []
  const agents: string[] = []
  const fetcher = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input)
    calls.push(url)
    agents.push((init?.headers as Record<string, string> | undefined)?.['user-agent'] ?? '')
    const route = routes[url]
    if (!route) throw new Error(`unexpected fetch ${url}`)
    return route()
  }) as typeof fetch
  return { fetcher, calls, agents }
}
const page = 'https://shopee.co.id/panci'
const none = { title: null, image: null }

test('reads og:title and og:image from a marketplace CDN', async () => {
  const cdn = 'https://down-id.img.susercontent.com/file/abc'
  const { fetcher } = fake({
    [page]: () => new Response(html(cdn)),
    [cdn]: () => new Response(PNG),
  })
  expect(await scrapeProduct(page, fetcher)).toEqual({ title: 'Panci & Tutup', image: PNG })
})

test('uses a crawler UA for Shopee and a mobile browser UA for Tokopedia', async () => {
  const shopee = 'https://shopee.co.id/panci'
  const tokped = 'https://www.tokopedia.com/toko/barang'
  const { fetcher, agents } = fake({
    [shopee]: () => new Response(html('https://evil.com/x.png')),
    [tokped]: () => new Response(html('https://evil.com/x.png')),
  })
  await scrapeProduct(shopee, fetcher)
  await scrapeProduct(tokped, fetcher)
  expect(agents[0]).toBe('Twitterbot/1.0')
  expect(agents[1]).toContain('iPhone')
})

test('follows a shortlink that redirects to the marketplace', async () => {
  const short = 'https://s.shopee.co.id/abc'
  const { fetcher, calls } = fake({
    [short]: () => new Response(null, { status: 302, headers: { location: page } }),
    [page]: () => new Response('<meta property="og:title" content="Panci">'),
  })
  expect((await scrapeProduct(short, fetcher)).title).toBe('Panci')
  expect(calls).toEqual([short, page])
})

test.each(['https://169.254.169.254/', 'https://evil.com/', 'http://shopee.co.id/x'])(
  'never follows a redirect to %s',
  async (location) => {
    const { fetcher, calls } = fake({
      [page]: () => new Response(null, { status: 302, headers: { location } }),
    })
    expect(await scrapeProduct(page, fetcher)).toEqual(none)
    expect(calls).toEqual([page])
  },
)

test('does not fetch an og:image from a foreign host', async () => {
  const { fetcher, calls } = fake({ [page]: () => new Response(html('https://evil.com/x.png')) })
  expect((await scrapeProduct(page, fetcher)).image).toBeNull()
  expect(calls).toEqual([page])
})

test('a 403 yields nothing', async () => {
  const { fetcher } = fake({ [page]: () => new Response('no', { status: 403 }) })
  expect(await scrapeProduct(page, fetcher)).toEqual(none)
})

test('a captcha page without og tags yields nothing', async () => {
  const { fetcher } = fake({ [page]: () => new Response('<h1>Verify you are human</h1>') })
  expect(await scrapeProduct(page, fetcher)).toEqual(none)
})

test('a network failure yields nothing', async () => {
  const { fetcher } = fake({})
  expect(await scrapeProduct(page, fetcher)).toEqual(none)
})

test('a non-marketplace url is never fetched', async () => {
  const { fetcher, calls } = fake({})
  expect(await scrapeProduct('https://localhost/', fetcher)).toEqual(none)
  expect(calls).toEqual([])
})

test('strips the Promo prefix and Tokopedia suffix from the title', async () => {
  const page = 'https://www.tokopedia.com/toko/barang'
  const { fetcher } = fake({
    [page]: () =>
      new Response('<meta property="og:title" content="Promo Panci Besar di Toko | Tokopedia"/>'),
  })
  expect((await scrapeProduct(page, fetcher)).title).toBe('Panci Besar di Toko')
})

test('checkLink reports ok, broken and unknown', async () => {
  const page = 'https://www.tokopedia.com/toko/barang'
  const withTitle = fake({
    [page]: () => new Response('<meta property="og:title" content="Panci"/>'),
  })
  expect(await checkLink(page, withTitle.fetcher)).toBe('ok')
  const gone = fake({ [page]: () => new Response('nope', { status: 404 }) })
  expect(await checkLink(page, gone.fetcher)).toBe('broken')
  const empty = fake({ [page]: () => new Response('<html></html>') })
  expect(await checkLink(page, empty.fetcher)).toBe('unknown')
  const offsite = fake({})
  expect(await checkLink('https://evil.com/x', offsite.fetcher)).toBe('unknown')
})
