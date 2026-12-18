/** Alamat situs tanpa slash di akhir, diambil dari BETTER_AUTH_URL. */
export const siteUrl = () =>
  (process.env.BETTER_AUTH_URL || 'http://localhost:3000').replace(/\/+$/, '')
