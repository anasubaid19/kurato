export type Marketplace = 'shopee' | 'tokopedia'

const DOMAINS: [string, Marketplace][] = [
  ['shopee.co.id', 'shopee'],
  ['shp.ee', 'shopee'],
  ['shope.ee', 'shopee'],
  ['tokopedia.com', 'tokopedia'],
  ['tokopedia.link', 'tokopedia'],
]

export const isHost = (host: string, domain: string) =>
  host === domain || host.endsWith(`.${domain}`)

export function marketplaceOf(url: string): Marketplace | null {
  const u = URL.parse(url)
  if (u?.protocol !== 'https:' || u.username || u.password || u.port) return null
  return DOMAINS.find(([domain]) => isHost(u.hostname, domain))?.[1] ?? null
}

export function extractUrl(text: string): string | null {
  return text.match(/https:\/\/\S+/)?.[0].replace(/[.,)\]!?]+$/, '') ?? null
}
