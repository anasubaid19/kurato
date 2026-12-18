import { createServerFn } from '@tanstack/react-start'
import {
  type BulkResult,
  bulkAddHandler,
  type CheckResult,
  checkLinksHandler,
  type Deps,
  removeCategoryHandler,
  removeProductHandler,
  reorderHandler,
  saveCategoryHandler,
  saveProductHandler,
  setOrderHandler,
} from './admin.handlers'
import { getSession, requireAdmin } from './auth'
import { catalog, UserError } from './catalog'
import { getDb } from './db'
import { extractUrl } from './link'
import { scrapeProduct } from './scrape'

export type Result = { ok: true } | { ok: false; error: string; unauthorized?: boolean }

async function run(action: (deps: Deps) => Promise<void>): Promise<Result> {
  try {
    await action({ db: getDb(), requireAdmin })
    return { ok: true }
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message }
    if (error instanceof Error && error.message === 'Unauthorized')
      return { ok: false, error: 'Sesi kamu sudah habis. Masuk lagi, ya.', unauthorized: true }
    console.error(error)
    return { ok: false, error: 'Terjadi kesalahan di server. Coba lagi.' }
  }
}

export const getAdminData = createServerFn({ method: 'GET' }).handler(async () => {
  if (!(await getSession())) return null
  const c = catalog(getDb())
  return c.listCategories({ publicOnly: false }).map((category) => ({
    ...category,
    products: c.listProducts(category.id, { publicOnly: false }),
  }))
})

export const getStats = createServerFn({ method: 'GET' }).handler(async () => {
  if (!(await getSession())) return null
  return catalog(getDb()).stats()
})

export const saveProduct = createServerFn({ method: 'POST' })
  .validator((data: unknown) => {
    if (!(data instanceof FormData)) throw new Error('expected FormData')
    return data
  })
  .handler(({ data }) => run((deps) => saveProductHandler(deps, data)))

export const removeProduct = createServerFn({ method: 'POST' })
  .validator((id: number) => Number(id))
  .handler(({ data }) => run((deps) => removeProductHandler(deps, data)))

export const saveCategory = createServerFn({ method: 'POST' })
  .validator((data: { id?: number; name: string; icon?: string | null }) => ({
    id: data.id ? Number(data.id) : undefined,
    name: String(data.name),
    icon: data.icon ? String(data.icon) : null,
  }))
  .handler(({ data }) => run((deps) => saveCategoryHandler(deps, data)))

export const removeCategory = createServerFn({ method: 'POST' })
  .validator((data: { id: number; withProducts?: boolean }) => ({
    id: Number(data.id),
    withProducts: data.withProducts === true,
  }))
  .handler(({ data }) => run((deps) => removeCategoryHandler(deps, data)))

export const setOrder = createServerFn({ method: 'POST' })
  .validator((data: { table: 'category' | 'product'; ids: number[] }) => ({
    table: data.table,
    ids: data.ids.map(Number),
  }))
  .handler(({ data }) => run((deps) => setOrderHandler(deps, data)))

export const bulkAdd = createServerFn({ method: 'POST' })
  .validator((data: { categoryId: number; text: string }) => ({
    categoryId: Number(data.categoryId),
    text: String(data.text),
  }))
  .handler(async ({ data }) => {
    let summary: BulkResult | undefined
    const result = await run(async (deps) => {
      summary = await bulkAddHandler(deps, data)
    })
    return result.ok && summary ? { ok: true as const, summary } : result
  })

export const checkLinks = createServerFn({ method: 'POST' }).handler(async () => {
  let summary: CheckResult | undefined
  const result = await run(async (deps) => {
    summary = await checkLinksHandler(deps)
  })
  return result.ok && summary ? { ok: true as const, summary } : result
})

export const reorder = createServerFn({ method: 'POST' })
  .validator((data: { table: 'category' | 'product'; id: number; dir: -1 | 1 }) => data)
  .handler(({ data }) => run((deps) => reorderHandler(deps, data)))

export const fetchFromLink = createServerFn({ method: 'POST' })
  .validator((text: string) => String(text))
  .handler(async ({ data }) => {
    let found = { title: null as string | null, image: null as string | null }
    const result = await run(async ({ requireAdmin }) => {
      await requireAdmin()
      const scraped = await scrapeProduct(extractUrl(data) ?? data.trim())
      if (!scraped.title && !scraped.image)
        throw new UserError(
          'Tidak bisa mengambil data dari link ini. Isi nama dan upload foto manual, ya.',
        )
      found = {
        title: scraped.title,
        image: scraped.image ? Buffer.from(scraped.image).toString('base64') : null,
      }
    })
    return result.ok ? { ...result, ...found } : result
  })
