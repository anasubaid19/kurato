import type { Database } from 'bun:sqlite'
import { catalog, type ProductInput, UserError } from './catalog'
import { deleteImage, saveImage } from './images'
import { extractUrl, marketplaceOf } from './link'
import { checkLink, scrapeProduct } from './scrape'

export type Deps = { db: Database; requireAdmin: () => Promise<void> }

const imageOf = (db: Database, id: number) =>
  db.query<{ image: string | null }, [number]>('SELECT image FROM product WHERE id = ?').get(id)
    ?.image ?? null

export async function saveProductHandler(deps: Deps, form: FormData): Promise<void> {
  await deps.requireAdmin()
  const id = Number(form.get('id') || 0)
  const old = id ? imageOf(deps.db, id) : null
  const photo = form.get('photo')
  const uploaded =
    photo instanceof File && photo.size > 0 ? await saveImage(await photo.bytes()) : null
  const input: ProductInput = {
    categoryId: Number(form.get('categoryId')),
    name: String(form.get('name') ?? ''),
    url: String(form.get('url') ?? ''),
    active: form.get('active') === 'true',
    note: String(form.get('note') ?? ''),
    price: String(form.get('price') ?? ''),
    image: uploaded ?? (form.get('removePhoto') === 'true' ? null : old),
  }
  try {
    const c = catalog(deps.db)
    if (id) c.updateProduct(id, input)
    else c.createProduct(input)
  } catch (error) {
    if (uploaded) await deleteImage(uploaded)
    throw error
  }
  if (old && old !== input.image) await deleteImage(old)
}

export async function removeProductHandler(deps: Deps, id: number): Promise<void> {
  await deps.requireAdmin()
  const image = imageOf(deps.db, id)
  catalog(deps.db).deleteProduct(id)
  if (image) await deleteImage(image)
}

export async function saveCategoryHandler(
  deps: Deps,
  { id, name, icon }: { id?: number; name: string; icon?: string | null },
): Promise<void> {
  await deps.requireAdmin()
  const c = catalog(deps.db)
  if (id) c.updateCategory(id, name, icon)
  else c.createCategory(name, icon)
}

export async function removeCategoryHandler(
  deps: Deps,
  { id, withProducts }: { id: number; withProducts: boolean },
): Promise<void> {
  await deps.requireAdmin()
  const images = catalog(deps.db).deleteCategory(id, { withProducts })
  await Promise.all(images.map(deleteImage))
}

export async function setOrderHandler(
  deps: Deps,
  { table, ids }: { table: 'category' | 'product'; ids: number[] },
): Promise<void> {
  await deps.requireAdmin()
  if (table !== 'category' && table !== 'product') throw new Error('invalid table')
  catalog(deps.db).setOrder(table, ids)
}

export async function reorderHandler(
  deps: Deps,
  { table, id, dir }: { table: 'category' | 'product'; id: number; dir: -1 | 1 },
): Promise<void> {
  await deps.requireAdmin()
  if (table !== 'category' && table !== 'product') throw new Error('invalid table')
  catalog(deps.db).move(table, id, dir === -1 ? -1 : 1)
}

const BULK_LIMIT = 20
const CONCURRENCY = 4

/** Jalankan `work` untuk tiap item dengan paling banyak CONCURRENCY berjalan bersamaan. */
async function mapLimited<T, R>(items: T[], work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
      while (next < items.length) {
        const i = next++
        results[i] = await work(items[i] as T)
      }
    }),
  )
  return results
}

/** `invalid`: bukan link Shopee/Tokopedia. `failed`: link benar tapi nama tidak bisa diambil. */
export type BulkResult = { added: number; skipped: number; invalid: string[]; failed: string[] }

/** Tambah banyak barang dari teks berisi link (satu per baris atau dipisah spasi). */
export async function bulkAddHandler(
  deps: Deps,
  { categoryId, text }: { categoryId: number; text: string },
  scrape: typeof scrapeProduct = scrapeProduct,
): Promise<BulkResult> {
  await deps.requireAdmin()
  const urls = [...new Set((text.match(/https:\/\/[^\s]+/g) ?? []).map((u) => extractUrl(u) ?? u))]
  if (urls.length === 0) throw new UserError('Tidak ada link yang ditemukan.')
  if (urls.length > BULK_LIMIT) throw new UserError(`Maksimal ${BULK_LIMIT} link sekali tambah.`)
  const c = catalog(deps.db)
  const known = new Set(c.listAllProducts().map((p) => p.url))
  const fresh = urls.filter((url) => marketplaceOf(url) && !known.has(url))
  const invalid = urls.filter((url) => !marketplaceOf(url))
  const failed: string[] = []

  const outcomes = await mapLimited(fresh, async (url) => {
    const scraped = await scrape(url)
    if (!scraped.title) return { url, ok: false as const }
    const image = scraped.image ? await saveImage(scraped.image).catch(() => null) : null
    try {
      c.createProduct({ categoryId, name: scraped.title, url, image, active: true })
      return { url, ok: true as const }
    } catch (error) {
      if (image) await deleteImage(image)
      if (error instanceof UserError) return { url, ok: false as const }
      throw error
    }
  })
  for (const outcome of outcomes) if (!outcome.ok) failed.push(outcome.url)
  return {
    added: outcomes.filter((o) => o.ok).length,
    skipped: urls.length - fresh.length - invalid.length,
    invalid,
    failed,
  }
}

export type CheckResult = { active: number; broken: number; unknown: number }

/** Cek semua link barang dan simpan statusnya. */
export async function checkAllLinks(
  db: Database,
  check: typeof checkLink = checkLink,
  { track = false } = {},
): Promise<CheckResult> {
  const c = catalog(db)
  const statuses = await mapLimited(c.listAllProducts(), async ({ id, url }) => {
    const status = await check(url)
    c.setLinkStatus(id, status, { track })
    return status
  })
  return {
    active: statuses.filter((s) => s === 'ok').length,
    broken: statuses.filter((s) => s === 'broken').length,
    unknown: statuses.filter((s) => s === 'unknown').length,
  }
}

export async function checkLinksHandler(
  deps: Deps,
  check: typeof checkLink = checkLink,
): Promise<CheckResult> {
  await deps.requireAdmin()
  return checkAllLinks(deps.db, check)
}
