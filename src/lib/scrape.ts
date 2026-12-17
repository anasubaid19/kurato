import { MAX_IMAGE_BYTES } from './images'
import { isHost, marketplaceOf } from './link'

export type Scraped = { title: string | null; image: Uint8Array | null }

const IMAGE_DOMAINS = ['susercontent.com', 'tokopedia.net', 'tokopedia-static.net']
const MAX_HTML_BYTES = 2 * 1024 * 1024
const MAX_REDIRECTS = 5
const TIMEOUT_MS = 8000
// User-agent jujur. Kalau marketplace menolak, admin upload foto manual.
const HEADERS = { 'user-agent': 'kurato-link-preview/1.0' }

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

async function fetchPage(start: string, fetcher: typeof fetch, signal: AbortSignal) {
  let url = start
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!marketplaceOf(url)) return null
    const res = await fetcher(url, { redirect: 'manual', signal, headers: HEADERS })
    const location = res.headers.get('location')
    if (res.status < 300 || res.status >= 400 || !location) return readCapped(res, MAX_HTML_BYTES)
    await res.body?.cancel()
    url = new URL(location, url).href
  }
  return null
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
