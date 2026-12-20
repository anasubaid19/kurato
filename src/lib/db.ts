import { Database } from 'bun:sqlite'
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

export const dataDir = () => resolve(process.env.DATA_DIR || './data')

const SCHEMA = `
CREATE TABLE IF NOT EXISTS category (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  position INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS product (
  id INTEGER PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES category(id),
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  image TEXT,
  position INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS click (
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES product(id) ON DELETE CASCADE,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS click_at ON click(at);
CREATE INDEX IF NOT EXISTS click_product ON click(product_id);
`

/** Kolom yang ditambahkan setelah rilis pertama. Aman dijalankan berulang. */
const MIGRATIONS = [
  ['category', 'icon', 'TEXT'],
  ['product', 'clicks', 'INTEGER NOT NULL DEFAULT 0'],
  ['product', 'created_at', 'INTEGER NOT NULL DEFAULT 0'],
  ['product', 'note', 'TEXT'],
  ['product', 'price', 'TEXT'],
  ['product', 'link_status', 'TEXT'],
  ['product', 'checked_at', 'INTEGER'],
  ['product', 'broken_streak', 'INTEGER NOT NULL DEFAULT 0'],
  ['click', 'visitor', 'TEXT'],
  ['click', 'ref', 'TEXT'],
] as const

function addColumn(db: Database, table: string, column: string, type: string) {
  const columns = db.query<{ name: string }, []>(`PRAGMA table_info(${table})`).all()
  if (!columns.some((c) => c.name === column))
    db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`)
}

export function openDb(path: string): Database {
  const db = new Database(path, { create: true })
  db.run('PRAGMA journal_mode=WAL')
  db.run('PRAGMA foreign_keys=ON')
  db.run(SCHEMA)
  for (const [table, column, type] of MIGRATIONS) addColumn(db, table, column, type)
  db.run('CREATE INDEX IF NOT EXISTS click_visitor ON click(product_id, visitor, at)')
  return db
}

let db: Database | undefined
export function getDb(): Database {
  if (!db) {
    mkdirSync(dataDir(), { recursive: true })
    db = openDb(join(dataDir(), 'kurato.db'))
    if (process.env.NODE_ENV === 'production' && process.env.LINK_CHECK !== 'off')
      void import('./link-monitor').then((m) => m.startLinkMonitor(db as Database))
  }
  return db
}
