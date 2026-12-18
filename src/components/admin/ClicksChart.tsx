import type { Stats } from '@/lib/catalog'

const dayFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})
const label = (date: string) => dayFormat.format(new Date(`${date}T00:00:00Z`))

const W = 600
const H = 160
const GAP = 3

/** Grafik batang klik per hari. Tabel tersembunyi di bawahnya untuk pembaca layar. */
export function ClicksChart({ daily }: { daily: Stats['daily'] }) {
  const max = Math.max(1, ...daily.map((d) => d.clicks))
  const bar = (W - GAP * (daily.length - 1)) / daily.length
  const first = daily[0]
  const last = daily.at(-1)

  return (
    <figure className="grid gap-2">
      <svg
        viewBox={`0 0 ${W} ${H + 2}`}
        role="img"
        aria-label={`Grafik klik per hari, ${daily.length} hari terakhir. Tertinggi ${max} klik.`}
        className="h-auto w-full"
      >
        <line x1="0" x2={W} y1={H + 1} y2={H + 1} className="stroke-border" strokeWidth="1" />
        {daily.map((day, i) => {
          const height = day.clicks === 0 ? 0 : Math.max(4, (day.clicks / max) * (H - 8))
          const x = i * (bar + GAP)
          return (
            <rect
              key={day.date}
              x={x}
              y={H - height}
              width={bar}
              height={height}
              rx={Math.min(3, bar / 2)}
              className="fill-foreground"
            >
              <title>{`${label(day.date)}: ${day.clicks} klik`}</title>
            </rect>
          )
        })}
      </svg>
      <figcaption className="flex justify-between text-caption text-muted-foreground tabular-nums">
        <span>{first && label(first.date)}</span>
        <span>puncak {max} klik/hari</span>
        <span>{last && label(last.date)}</span>
      </figcaption>
      <table className="sr-only">
        <caption>Klik per hari</caption>
        <thead>
          <tr>
            <th scope="col">Tanggal</th>
            <th scope="col">Klik</th>
          </tr>
        </thead>
        <tbody>
          {daily.map((day) => (
            <tr key={day.date}>
              <td>{label(day.date)}</td>
              <td>{day.clicks}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
