import { MAX_IMAGE_BYTES } from './images'
import { isHost, marketplaceOf } from './link'

export type Scraped = { title: string | null; image: Uint8Array | null }

const IMAGE_DOMAINS = ['susercontent.com', 'tokopedia.net', 'tokopedia-static.net']
const MAX_HTML_BYTES = 2 * 1024 * 1024
const MAX_REDIRECTS = 5
const TIMEOUT_MS = 8000
// Tokopedia memutus koneksi untuk UA bot (termasuk crawler pratinjau), jadi pakai UA browser ponsel.
// Gambar tetap diambil dengan UA jujur. Kalau diblokir, admin isi manual.
const HEADERS = { 'user-agent': 'kurato-link-preview/1.0' }
const TOKOPEDIA_HEADERS = {
  'user-agent':
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
}
// Shopee hanya mengirim og:title/og:image ke crawler pratinjau tautan; UA biasa dapat shell SPA tanpa og.
const SHOPEE_HEADERS = { 'user-agent': 'Twitterbot/1.0' }
const headersFor = (url: string) =>
  marketplaceOf(url) === 'shopee' ? SHOPEE_HEADERS : TOKOPEDIA_HEADERS

/** Judul og:title Tokopedia: "Promo <nama> di <toko> | Tokopedia". Buang awalan dan akhiran yang pasti. */
const cleanTitle = (title: string | null) =>
  title
    ?.replace(/\s*\|\s*Tokopedia\s*$/i, '')
    .replace(/^Promo\s+/i, '')
    .trim() || null

const ENTITIES: Record<string, string> = { amp: '&', quot: '"', '#39': "'", lt: '<', gt: '>' }
const decode = (s: string) =>
  s.replace(/&(amp|quot|#39|lt|gt);/g, (_, e: string) => ENTITIES[e] ?? '')

async function readCapped(res: Response, max: number): Promise<Uint8Array | null> {
  if (!res.ok || !res.body) {
    await res.body?.cancel()
    return null
  }
  const chunks: Uint8Array[] = []
  let size = 0
  for await (const chunk of res.body) {
    size += chunk.length
    if (size > max) return null
    chunks.push(chunk)
  }
  return new Uint8Array(await new Blob(chunks as BlobPart[]).arrayBuffer())
}

/** Ikuti redirect (hanya ke domain marketplace) dan kembalikan respons akhir. */
async function followRedirects(start: string, fetcher: typeof fetch, signal: AbortSignal) {
  let url = start
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!marketplaceOf(url)) return null
    const res = await fetcher(url, { redirect: 'manual', signal, headers: headersFor(url) })
    const location = res.headers.get('location')
    if (res.status < 300 || res.status >= 400 || !location) return res
    await res.body?.cancel()
    url = new URL(location, url).href
  }
  return null
}

async function fetchPage(start: string, fetcher: typeof fetch, signal: AbortSignal) {
  const res = await followRedirects(start, fetcher, signal)
  return res ? readCapped(res, MAX_HTML_BYTES) : null
}

export type LinkHealth = 'ok' | 'broken' | 'unknown'

/**
 * Cek apakah link barang masih hidup. 'broken' hanya untuk 404/410; halaman yang dimuat tapi
 * tanpa og:title (SPA kosong, diblokir) dianggap 'unknown' karena tidak bisa dipastikan.
 */
export async function checkLink(url: string, fetcher: typeof fetch = fetch): Promise<LinkHealth> {
  try {
    const res = await followRedirects(url, fetcher, AbortSignal.timeout(TIMEOUT_MS))
    if (!res) return 'unknown'
    if (res.status === 404 || res.status === 410) {
      await res.body?.cancel()
      return 'broken'
    }
    const html = await readCapped(res, MAX_HTML_BYTES)
    return html && readTags(html).title ? 'ok' : 'unknown'
  } catch {
    return 'unknown'
  }
}

function readTags(html: Uint8Array) {
  const tags: Record<string, string> = {}
  new HTMLRewriter()
    .on('meta[property^="og:"]', {
      element(el) {
        const content = el.getAttribute('content')
        if (content) tags[el.getAttribute('property') as string] ??= decode(content).trim()
      },
    })
    .transform(new TextDecoder().decode(html))
  return { title: tags['og:title'] || null, image: tags['og:image'] || null }
}

function isImageUrl(url: string) {
  const u = URL.parse(url)
  if (u?.protocol !== 'https:' || u.username || u.password || u.port) return false
  return IMAGE_DOMAINS.some((domain) => isHost(u.hostname, domain))
}

/** Best effort: kegagalan jaringan atau blokir menghasilkan null, bukan error. */
export async function scrapeProduct(url: string, fetcher: typeof fetch = fetch): Promise<Scraped> {
  const signal = AbortSignal.timeout(TIMEOUT_MS)
  let tags: { title: string | null; image: string | null }
  try {
    const html = await fetchPage(url, fetcher, signal)
    if (!html) return { title: null, image: null }
    tags = readTags(html)
    if (marketplaceOf(url) === 'tokopedia') tags.title = cleanTitle(tags.title)
  } catch {
    return { title: null, image: null }
  }
  if (!tags.image || !isImageUrl(tags.image)) return { title: tags.title, image: null }
  try {
    const res = await fetcher(tags.image, { redirect: 'error', signal, headers: HEADERS })
    return { title: tags.title, image: await readCapped(res, MAX_IMAGE_BYTES) }
  } catch {
    return { title: tags.title, image: null }
  }
}
