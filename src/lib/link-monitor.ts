import type { Database } from 'bun:sqlite'
import { checkAllLinks } from './admin.handlers'
import { catalog } from './catalog'

const HOUR_MS = 60 * 60 * 1000
const INTERVAL_S = 23 * 60 * 60

/** Jalankan cek link kalau terakhir dicek lebih dari ~sehari lalu. Mengembalikan true kalau berjalan. */
export async function runLinkCheckIfDue(
  db: Database,
  now = Math.floor(Date.now() / 1000),
  check?: Parameters<typeof checkAllLinks>[1],
): Promise<boolean> {
  const c = catalog(db)
  const last = c.lastCheckAt()
  if (last !== null && now - last < INTERVAL_S) return false
  const result = await checkAllLinks(db, check, { track: true })
  const hidden = c.hideBroken()
  console.log(
    `[link-monitor] ${result.active} aktif, ${result.broken} rusak, ${result.unknown} tidak pasti, ${hidden.length} disembunyikan`,
  )
  return true
}

let started = false

/** Cek terjadwal: tiap jam memeriksa apakah sudah waktunya, lalu cek semua link sekali sehari. */
export function startLinkMonitor(db: Database): void {
  if (started) return
  started = true
  let running = false
  const tick = async () => {
    if (running) return
    running = true
    try {
      await runLinkCheckIfDue(db)
    } catch (error) {
      console.error('[link-monitor] gagal', error)
    } finally {
      running = false
    }
  }
  setTimeout(tick, 60_000).unref()
  setInterval(tick, HOUR_MS).unref()
}
