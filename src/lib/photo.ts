const TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_BYTES = 5 * 1024 * 1024

/** Cek awal di browser supaya errornya langsung muncul. Server tetap memvalidasi isi file. */
export function photoError(file: { type: string; size: number }): string | null {
  if (!TYPES.has(file.type)) return 'Foto harus JPG, PNG, atau WebP.'
  if (file.size > MAX_BYTES) return 'Ukuran foto maksimal 5 MB.'
  return null
}
