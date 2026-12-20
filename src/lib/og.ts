/** Gambar bagikan bawaan situs (1200x630). Foto barang tidak memakai ukuran ini. */
export const OG_FALLBACK = '/og-image.png'

export const ogFallbackMeta = (origin: string) => [
  { property: 'og:image', content: `${origin}${OG_FALLBACK}` },
  { property: 'og:image:width', content: '1200' },
  { property: 'og:image:height', content: '630' },
  { property: 'og:image:alt', content: 'kurato: barang Shopee dan Tokopedia pilihan' },
]

/** og:image untuk halaman dengan foto sendiri; kembali ke gambar bawaan kalau tidak ada. */
export const ogImageMeta = (origin: string, image: string | null) =>
  image ? [{ property: 'og:image', content: `${origin}/img/${image}` }] : ogFallbackMeta(origin)
