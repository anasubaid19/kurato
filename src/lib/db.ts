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
`

export function openDb(path: string): Database {
  const db = new Database(path, { create: true })
  db.run('PRAGMA journal_mode=WAL')
  db.run('PRAGMA foreign_keys=ON')
  db.run(SCHEMA)
  const columns = db.query<{ name: string }, []>('PRAGMA table_info(category)').all()
  if (!columns.some((column) => column.name === 'icon'))
    db.run('ALTER TABLE category ADD COLUMN icon TEXT')
  return db
}

let db: Database | undefined
export function getDb(): Database {
  if (!db) {
    mkdirSync(dataDir(), { recursive: true })
    db = openDb(join(dataDir(), 'kurato.db'))
  }
  return db
}
