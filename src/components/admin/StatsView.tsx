import type { Stats } from '@/lib/catalog'
import { ClicksChart } from './ClicksChart'

const number = new Intl.NumberFormat('id-ID')
const when = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
})

function Tile({
  title,
  value,
  hint,
  primary,
}: {
  title: string
  value: number
  hint?: string
  primary?: boolean
}) {
  return (
    <div className={`rounded-3xl border bg-card p-4 shadow-xs ${primary ? 'col-span-2 py-6' : ''}`}>
      <dt className="text-caption text-muted-foreground">{title}</dt>
      <dd className={`mt-1 tabular-nums ${primary ? 'text-display' : 'text-title'}`}>
        {number.format(value)}
      </dd>
      {hint && <p className="mt-1 text-caption text-muted-foreground">{hint}</p>}
    </div>
  )
}

function Ranking({
  items,
  empty,
}: {
  items: { key: number | string; name: string; sub?: string; value: number }[]
  empty: string
}) {
  const max = Math.max(1, ...items.map((item) => item.value))
  if (items.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
  return (
    <ol className="grid gap-3">
      {items.map((item, i) => (
        <li key={item.key} className="grid gap-1.5">
          <div className="flex items-baseline gap-2 text-sm">
            <span className="w-5 shrink-0 text-muted-foreground tabular-nums">{i + 1}</span>
            <span className="min-w-0 flex-1 break-words">
              {item.name}
              {item.sub && <span className="text-muted-foreground"> · {item.sub}</span>}
            </span>
            <span className="shrink-0 tabular-nums">{number.format(item.value)} klik</span>
          </div>
          <div aria-hidden className="ml-7 h-1.5 rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-foreground"
              style={{ width: `${(item.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  )
}

const section = 'grid gap-4 rounded-3xl border bg-card p-4 shadow-xs'

export function StatsView({ stats }: { stats: Stats }) {
  const { totals, daily, topProducts, topCategories, sources, links } = stats
  const checked = links.ok + links.broken + links.unknown
  return (
    <div className="grid gap-4">
      <dl className="grid grid-cols-2 gap-3">
        <Tile primary title="Klik 7 hari" value={totals.clicks7} />
        <Tile title="Klik 30 hari" value={totals.clicks30} />
        <Tile
          title="Total klik"
          value={totals.clicks}
          hint="Sejak awal, termasuk klik lama tanpa tanggal"
        />
      </dl>
      <p className="text-sm text-muted-foreground tabular-nums">
        {number.format(totals.products)} barang di {number.format(totals.categories)} kategori
        {totals.hidden > 0 && `, ${number.format(totals.hidden)} disembunyikan`}.
      </p>

      <section aria-labelledby="chart-title" className={section}>
        <h2 id="chart-title" className="text-label">
          Klik per hari
        </h2>
        <ClicksChart daily={daily} />
      </section>

      <section aria-labelledby="top-products" className={section}>
        <h2 id="top-products" className="text-label">
          Barang terpopuler (30 hari)
        </h2>
        <Ranking
          empty="Belum ada klik dalam 30 hari terakhir."
          items={topProducts.map((p) => ({
            key: p.id,
            name: p.name,
            sub: p.category,
            value: p.clicks30,
          }))}
        />
      </section>

      <section aria-labelledby="top-categories" className={section}>
        <h2 id="top-categories" className="text-label">
          Kategori terpopuler (30 hari)
        </h2>
        <Ranking
          empty="Belum ada klik dalam 30 hari terakhir."
          items={topCategories.map((c) => ({ key: c.id, name: c.name, value: c.clicks30 }))}
        />
      </section>

      <section aria-labelledby="sources" className={section}>
        <h2 id="sources" className="text-label">
          Asal klik (30 hari)
        </h2>
        <Ranking
          empty="Belum ada klik dalam 30 hari terakhir."
          items={sources.map((s) => ({
            key: s.ref ?? '',
            name: s.ref ?? 'Tanpa penanda',
            value: s.clicks30,
          }))}
        />
        <p className="text-caption text-muted-foreground">
          Tambahkan <code>?ref=ig</code> atau <code>?ref=wa</code> di akhir link yang kamu bagikan.
        </p>
      </section>

      <section aria-labelledby="link-health" className={section}>
        <h2 id="link-health" className="text-label">
          Kesehatan link
        </h2>
        <p className="text-sm text-muted-foreground tabular-nums">
          {links.ok} aktif · {links.broken} rusak · {links.unknown} tidak bisa dipastikan ·{' '}
          {links.unchecked} belum dicek
        </p>
        <p className="text-caption text-muted-foreground">
          {links.lastCheckedAt && checked > 0
            ? `Terakhir dicek ${when.format(new Date(links.lastCheckedAt * 1000))} WIB.`
            : 'Belum pernah dicek.'}{' '}
          Jalankan “Cek semua link” di halaman daftar untuk memperbarui.
        </p>
        {links.brokenList.length > 0 && (
          <ul className="grid gap-1.5 text-sm">
            {links.brokenList.map((item) => (
              <li key={item.id} className="break-words text-destructive">
                {item.name}
                <span className="text-muted-foreground"> · {item.category}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
