import type { Database } from 'bun:sqlite'
import { isCategoryIcon } from './category-icons'
import { marketplaceOf } from './link'

export type Category = {
  id: number
  name: string
  slug: string
  icon: string | null
  position: number
  count: number
}
export type Product = {
  id: number
  categoryId: number
  name: string
  url: string
  image: string | null
  position: number
  active: boolean
}
export type ProductInput = Omit<Product, 'id' | 'position'>

/** Error dengan pesan yang aman ditampilkan ke admin. */
export class UserError extends Error {}

const RESERVED = new Set(['admin', 'api', 'img'])

const slugify = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

function cleanName(name: string) {
  const clean = name.trim()
  if (!clean) throw new UserError('Nama wajib diisi.')
  return clean
}

function cleanIcon(icon: string | null | undefined) {
  if (!icon) return null
  if (!isCategoryIcon(icon)) throw new UserError('Ikon tidak dikenal.')
  return icon
}

type ProductRow = Omit<Product, 'active'> & { active: number }

export function catalog(db: Database) {
  const categorySql = (where: string, having = '') => `
    SELECT c.id, c.name, c.slug, c.icon, c.position, COUNT(p.id) AS count
    FROM category c LEFT JOIN product p ON p.category_id = c.id AND p.active = 1
    ${where} GROUP BY c.id ${having} ORDER BY c.position, c.id`

  const validate = (input: ProductInput) => {
    if (!marketplaceOf(input.url)) throw new UserError('Link harus dari Shopee atau Tokopedia.')
    if (!db.query('SELECT 1 FROM category WHERE id = ?').get(input.categoryId))
      throw new UserError('Kategori tidak ditemukan.')
    return [input.categoryId, cleanName(input.name), input.url, input.image, +input.active] as const
  }

  return {
    listCategories: ({ publicOnly }: { publicOnly: boolean }) =>
      db.query<Category, []>(categorySql('', publicOnly ? 'HAVING count > 0' : '')).all(),

    getCategoryBySlug: (slug: string) =>
      db.query<Category, [string]>(categorySql('WHERE c.slug = ?')).get(slug),

    listProducts: (categoryId: number, { publicOnly }: { publicOnly: boolean }): Product[] =>
      db
        .query<ProductRow, [number]>(
          `SELECT id, category_id AS categoryId, name, url, image, position, active FROM product
           WHERE category_id = ? ${publicOnly ? 'AND active = 1' : ''} ORDER BY position, id`,
        )
        .all(categoryId)
        .map((row) => ({ ...row, active: !!row.active })),

    createCategory(name: string, icon?: string | null): Category {
      const clean = cleanName(name)
      const cleanedIcon = cleanIcon(icon)
      const slug = slugify(clean)
      if (!slug || RESERVED.has(slug))
        throw new UserError(`Nama “${clean}” tidak bisa dipakai. Coba nama lain.`)
      if (db.query('SELECT 1 FROM category WHERE slug = ?').get(slug))
        throw new UserError(`Kategori “${clean}” sudah ada. Pakai nama lain.`)
      const row = db
        .query<Omit<Category, 'count'>, [string, string, string | null]>(
          `INSERT INTO category (name, slug, icon, position)
           VALUES (?, ?, ?, (SELECT COALESCE(MAX(position), 0) + 1 FROM category))
           RETURNING id, name, slug, icon, position`,
        )
        .get(clean, slug, cleanedIcon)
      if (!row) throw new Error('insert category returned no row')
      return { ...row, count: 0 }
    },

    updateCategory(id: number, name: string, icon?: string | null) {
      db.run('UPDATE category SET name = ?, icon = ? WHERE id = ?', [
        cleanName(name),
        cleanIcon(icon),
        id,
      ])
    },

    deleteCategory(id: number) {
      if (db.query('SELECT 1 FROM product WHERE category_id = ?').get(id))
        throw new UserError(
          'Kategori ini masih berisi barang. Hapus atau pindahkan dulu barangnya.',
        )
      db.run('DELETE FROM category WHERE id = ?', [id])
    },

    createProduct(input: ProductInput): Product {
      const values = validate(input)
      const row = db
        .query<{ id: number; position: number }, [number, string, string, string | null, number]>(
          `INSERT INTO product (category_id, name, url, image, active, position)
           VALUES (?1, ?2, ?3, ?4, ?5,
             (SELECT COALESCE(MAX(position), 0) + 1 FROM product WHERE category_id = ?1))
           RETURNING id, position`,
        )
        .get(...values)
      if (!row) throw new Error('insert product returned no row')
      return { ...input, name: values[1], ...row }
    },

    updateProduct(id: number, input: ProductInput) {
      db.run(
        'UPDATE product SET category_id = ?, name = ?, url = ?, image = ?, active = ? WHERE id = ?',
        [...validate(input), id],
      )
    },

    deleteProduct(id: number) {
      db.run('DELETE FROM product WHERE id = ?', [id])
    },

    move: db.transaction((table: 'category' | 'product', id: number, dir: -1 | 1) => {
      const scope =
        table === 'product'
          ? 'WHERE category_id = (SELECT category_id FROM product WHERE id = ?1)'
          : 'WHERE ?1 IS NOT NULL'
      const ids = db
        .query<{ id: number }, [number]>(`SELECT id FROM ${table} ${scope} ORDER BY position, id`)
        .all(id)
        .map((r) => r.id)
      const from = ids.indexOf(id)
      const to = from + dir
      if (from < 0 || to < 0 || to >= ids.length) return
      ;[ids[from], ids[to]] = [ids[to] as number, ids[from] as number]
      ids.forEach((rowId, i) => {
        db.run(`UPDATE ${table} SET position = ? WHERE id = ?`, [i + 1, rowId])
      })
    }),
  }
}
