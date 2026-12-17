import type { Database } from 'bun:sqlite'
import { catalog, type ProductInput } from './catalog'
import { deleteImage, saveImage } from './images'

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

export async function removeCategoryHandler(deps: Deps, id: number): Promise<void> {
  await deps.requireAdmin()
  catalog(deps.db).deleteCategory(id)
}

export async function reorderHandler(
  deps: Deps,
  { table, id, dir }: { table: 'category' | 'product'; id: number; dir: -1 | 1 },
): Promise<void> {
  await deps.requireAdmin()
  if (table !== 'category' && table !== 'product') throw new Error('invalid table')
  catalog(deps.db).move(table, id, dir === -1 ? -1 : 1)
}
