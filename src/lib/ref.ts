/** Penanda asal klik dari `?ref=` (misalnya ig, wa). Selain huruf kecil, angka, - dan _ dibuang. */
export function cleanRef(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const ref = value.trim().toLowerCase()
  return /^[a-z0-9_-]{1,20}$/.test(ref) ? ref : null
}

/** Alamat pengalihan klik, membawa penanda asal kalau ada dan valid. */
export const goHref = (id: number, ref?: unknown) => {
  const clean = cleanRef(ref)
  return `/go/${id}${clean ? `?ref=${clean}` : ''}`
}
