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
export type LinkStatus = 'ok' | 'broken' | 'unknown'
export type Product = {
  id: number
  categoryId: number
  name: string
  url: string
  image: string | null
  position: number
  active: boolean
  note: string | null
  price: string | null
  clicks: number
  /** Waktu barang ditambahkan (detik unix). 0 untuk data lama. */
  createdAt: number
  linkStatus: LinkStatus | null
  checkedAt: number | null
}
export type ProductInput = Pick<Product, 'categoryId' | 'name' | 'url' | 'image' | 'active'> &
  Partial<Pick<Product, 'note' | 'price'>>

/** Zona waktu statistik: WIB (UTC+7). Hari baru dihitung dari tengah malam WIB. */
const STATS_OFFSET = 7 * 60 * 60
/** Klik berulang dari pengunjung yang sama pada barang yang sama dihitung sekali dalam rentang ini (detik). */
const CLICK_WINDOW = 3600
/** Cek terjadwal berturut-turut yang rusak sebelum barang disembunyikan otomatis. */
const HIDE_AFTER_BROKEN = 2
const DAY = 24 * 60 * 60
const STATS_DAYS = 30

export type Stats = {
  totals: {
    categories: number
    products: number
    hidden: number
    clicks: number
    clicks7: number
    clicks30: number
  }
  daily: { date: string; clicks: number }[]
  topProducts: {
    id: number
    name: string
    category: string
    clicks30: number
    clicksTotal: number
  }[]
  topCategories: { id: number; name: string; clicks30: number }[]
  /** Klik 30 hari per asal; ref null = tanpa penanda. */
  sources: { ref: string | null; clicks30: number }[]
  links: {
    ok: number
    broken: number
    unknown: number
    unchecked: number
    lastCheckedAt: number | null
    brokenList: { id: number; name: string; category: string }[]
  }
}

const MAX_NOTE = 200
const MAX_PRICE = 40

/** Error dengan pesan yang aman ditampilkan ke admin. */
export class UserError extends Error {}

const RESERVED = new Set(['admin', 'api', 'img', 'go'])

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

function cleanOptional(value: string | null | undefined, max: number, label: string) {
  const clean = value?.trim()
  if (!clean) return null
  if (clean.length > max) throw new UserError(`${label} maksimal ${max} karakter.`)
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
    return [
      input.categoryId,
      cleanName(input.name),
      input.url,
      input.image,
      +input.active,
      cleanOptional(input.note, MAX_NOTE, 'Catatan'),
      cleanOptional(input.price, MAX_PRICE, 'Harga'),
    ] as const
  }

  const PRODUCT_COLUMNS = `id, category_id AS categoryId, name, url, image, position, active, note, price,
    clicks, created_at AS createdAt, link_status AS linkStatus, checked_at AS checkedAt`

  return {
    listCategories: ({ publicOnly }: { publicOnly: boolean }) =>
      db.query<Category, []>(categorySql('', publicOnly ? 'HAVING count > 0' : '')).all(),

    getCategoryBySlug: (slug: string) =>
      db.query<Category, [string]>(categorySql('WHERE c.slug = ?')).get(slug),

    getProduct: (id: number, { publicOnly }: { publicOnly: boolean }): Product | null => {
      const row = db
        .query<ProductRow, [number]>(
          `SELECT ${PRODUCT_COLUMNS} FROM product WHERE id = ? ${publicOnly ? 'AND active = 1' : ''}`,
        )
        .get(id)
      return row ? { ...row, active: !!row.active } : null
    },

    listProducts: (categoryId: number, { publicOnly }: { publicOnly: boolean }): Product[] =>
      db
        .query<ProductRow, [number]>(
          `SELECT ${PRODUCT_COLUMNS} FROM product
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

    /** Hapus kategori. Kalau masih berisi barang, wajib `withProducts`. Mengembalikan foto yang ikut terhapus. */
    deleteCategory(id: number, { withProducts = false } = {}): string[] {
      const images = db
        .query<{ image: string | null }, [number]>(
          'SELECT image FROM product WHERE category_id = ?',
        )
        .all(id)
      if (images.length > 0 && !withProducts)
        throw new UserError(
          'Kategori ini masih berisi barang. Hapus atau pindahkan dulu barangnya.',
        )
      db.transaction(() => {
        db.run('DELETE FROM product WHERE category_id = ?', [id])
        db.run('DELETE FROM category WHERE id = ?', [id])
      })()
      return images.flatMap((row) => (row.image ? [row.image] : []))
    },

    createProduct(input: ProductInput): Product {
      const values = validate(input)
      const row = db
        .query<{ id: number; position: number; createdAt: number }, (typeof values)[number][]>(
          `INSERT INTO product (category_id, name, url, image, active, note, price, position, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7,
             (SELECT COALESCE(MAX(position), 0) + 1 FROM product WHERE category_id = ?1),
             CAST(strftime('%s', 'now') AS INTEGER))
           RETURNING id, position, created_at AS createdAt`,
        )
        .get(...values)
      if (!row) throw new Error('insert product returned no row')
      return {
        ...input,
        name: values[1],
        note: values[5],
        price: values[6],
        clicks: 0,
        linkStatus: null,
        checkedAt: null,
        ...row,
      }
    },

    updateProduct(id: number, input: ProductInput) {
      const values = validate(input)
      const old = db
        .query<{ url: string }, [number]>('SELECT url FROM product WHERE id = ?')
        .get(id)
      db.run(
        `UPDATE product SET category_id = ?, name = ?, url = ?, image = ?, active = ?, note = ?, price = ?
         WHERE id = ?`,
        [...values, id],
      )
      // Link berubah: status cek lama tidak berlaku lagi.
      if (old && old.url !== input.url)
        db.run('UPDATE product SET link_status = NULL, checked_at = NULL WHERE id = ?', [id])
      db.run('UPDATE product SET broken_streak = 0 WHERE id = ?', [id])
    },

    /**
     * Catat satu klik dan kembalikan tujuan redirect. null kalau barang tidak ada atau disembunyikan.
     * Pengunjung yang sama (visitor) pada barang yang sama hanya dihitung sekali per jam;
     * tetap diarahkan, tapi tidak menambah angka.
     */
    recordClick: db.transaction(
      (
        id: number,
        at = Math.floor(Date.now() / 1000),
        visitor: string | null = null,
        ref: string | null = null,
      ): string | null => {
        const row = db
          .query<{ url: string }, [number]>('SELECT url FROM product WHERE id = ? AND active = 1')
          .get(id)
        if (!row) return null
        if (visitor) {
          const seen = db
            .query<{ n: number }, [number, string, number]>(
              'SELECT 1 AS n FROM click WHERE product_id = ? AND visitor = ? AND at > ? LIMIT 1',
            )
            .get(id, visitor, at - CLICK_WINDOW)
          if (seen) return row.url
        }
        db.run('UPDATE product SET clicks = clicks + 1 WHERE id = ?', [id])
        db.run('INSERT INTO click (product_id, at, visitor, ref) VALUES (?, ?, ?, ?)', [
          id,
          at,
          visitor,
          ref,
        ])
        return row.url
      },
    ),

    /** Ringkasan untuk dashboard admin. Hari dihitung dalam WIB. */
    stats(now = Math.floor(Date.now() / 1000)): Stats {
      const today = Math.floor((now + STATS_OFFSET) / DAY) * DAY - STATS_OFFSET
      const since30 = today - (STATS_DAYS - 1) * DAY
      const since7 = today - 6 * DAY
      const count = (sql: string, ...args: (string | number)[]) =>
        db.query<{ n: number }, (string | number)[]>(sql).get(...args)?.n ?? 0

      const perDay = new Map(
        db
          .query<{ d: string; n: number }, [number]>(
            `SELECT date(at, 'unixepoch', '+7 hours') AS d, COUNT(*) AS n
             FROM click WHERE at >= ? GROUP BY d`,
          )
          .all(since30)
          .map((row) => [row.d, row.n]),
      )
      const daily = Array.from({ length: STATS_DAYS }, (_, i) => {
        const date = new Date((since30 + i * DAY + STATS_OFFSET) * 1000).toISOString().slice(0, 10)
        return { date, clicks: perDay.get(date) ?? 0 }
      })

      const status = (value: LinkStatus) =>
        count('SELECT COUNT(*) AS n FROM product WHERE link_status = ?', value)
      const unchecked = count('SELECT COUNT(*) AS n FROM product WHERE link_status IS NULL')

      return {
        totals: {
          categories: count('SELECT COUNT(*) AS n FROM category'),
          products: count('SELECT COUNT(*) AS n FROM product'),
          hidden: count('SELECT COUNT(*) AS n FROM product WHERE active = 0'),
          clicks: count('SELECT COALESCE(SUM(clicks), 0) AS n FROM product'),
          clicks7: count('SELECT COUNT(*) AS n FROM click WHERE at >= ?', since7),
          clicks30: count('SELECT COUNT(*) AS n FROM click WHERE at >= ?', since30),
        },
        daily,
        topProducts: db
          .query<Stats['topProducts'][number], [number]>(
            `SELECT p.id, p.name, c.name AS category, COUNT(k.id) AS clicks30, p.clicks AS clicksTotal
             FROM product p JOIN category c ON c.id = p.category_id
             JOIN click k ON k.product_id = p.id AND k.at >= ?
             GROUP BY p.id ORDER BY clicks30 DESC, p.clicks DESC, p.id LIMIT 10`,
          )
          .all(since30),
        topCategories: db
          .query<Stats['topCategories'][number], [number]>(
            `SELECT c.id, c.name, COUNT(k.id) AS clicks30
             FROM category c JOIN product p ON p.category_id = c.id
             JOIN click k ON k.product_id = p.id AND k.at >= ?
             GROUP BY c.id ORDER BY clicks30 DESC, c.id LIMIT 5`,
          )
          .all(since30),
        sources: db
          .query<Stats['sources'][number], [number]>(
            `SELECT ref, COUNT(*) AS clicks30 FROM click WHERE at >= ?
             GROUP BY ref ORDER BY clicks30 DESC, ref LIMIT 8`,
          )
          .all(since30),
        links: {
          ok: status('ok'),
          broken: status('broken'),
          unknown: status('unknown'),
          unchecked,
          lastCheckedAt:
            db.query<{ at: number | null }, []>('SELECT MAX(checked_at) AS at FROM product').get()
              ?.at ?? null,
          brokenList: db
            .query<Stats['links']['brokenList'][number], []>(
              `SELECT p.id, p.name, c.name AS category FROM product p
               JOIN category c ON c.id = p.category_id
               WHERE p.link_status = 'broken' ORDER BY p.name`,
            )
            .all(),
        },
      }
    },

    productUrl: (id: number) =>
      db
        .query<{ url: string }, [number]>('SELECT url FROM product WHERE id = ? AND active = 1')
        .get(id)?.url ?? null,

    listAllProducts: () =>
      db.query<{ id: number; url: string }, []>('SELECT id, url FROM product ORDER BY id').all(),

    /**
     * Simpan hasil cek link. `track`: hitung sebagai satu cek terjadwal; status rusak berturut-turut
     * menaikkan `broken_streak`. Status selain rusak selalu mengembalikannya ke 0.
     */
    setLinkStatus(id: number, status: LinkStatus, { track = false } = {}) {
      const streak = status !== 'broken' ? '0' : track ? 'broken_streak + 1' : 'broken_streak'
      db.run(
        `UPDATE product SET link_status = ?, broken_streak = ${streak},
         checked_at = CAST(strftime('%s', 'now') AS INTEGER) WHERE id = ?`,
        [status, id],
      )
    },

    /** Sembunyikan barang yang rusak di `threshold` cek terjadwal berturut-turut. Mengembalikan id-nya. */
    hideBroken(threshold = HIDE_AFTER_BROKEN): number[] {
      return db
        .query<{ id: number }, [number]>(
          'UPDATE product SET active = 0 WHERE active = 1 AND broken_streak >= ? RETURNING id',
        )
        .all(threshold)
        .map((row) => row.id)
    },

    /** Waktu cek link terakhir (detik), atau null kalau belum pernah. */
    lastCheckAt: () =>
      db.query<{ at: number | null }, []>('SELECT MAX(checked_at) AS at FROM product').get()?.at ??
      null,

    /** Urutkan ulang persis sesuai `ids`. Untuk barang, semua id harus satu kategori dan lengkap. */
    setOrder: db.transaction((table: 'category' | 'product', ids: number[]) => {
      const unique = new Set(ids)
      if (unique.size !== ids.length || ids.length === 0) throw new Error('invalid order')
      const marks = ids.map(() => '?').join(',')
      if (table === 'product') {
        const rows = db
          .query<{ categoryId: number }, number[]>(
            `SELECT DISTINCT category_id AS categoryId FROM product WHERE id IN (${marks})`,
          )
          .all(...ids)
        const [only] = rows
        const total = only
          ? db
              .query<{ n: number }, [number]>(
                'SELECT COUNT(*) AS n FROM product WHERE category_id = ?',
              )
              .get(only.categoryId)?.n
          : 0
        if (rows.length !== 1 || total !== ids.length) throw new Error('invalid order')
      } else {
        const total = db.query<{ n: number }, []>('SELECT COUNT(*) AS n FROM category').get()?.n
        if (total !== ids.length) throw new Error('invalid order')
      }
      ids.forEach((id, i) => {
        db.run(`UPDATE ${table} SET position = ? WHERE id = ?`, [i + 1, id])
      })
    }),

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
