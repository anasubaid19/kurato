import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { bulkAdd } from '@/lib/admin.functions'
import { LiveStatus } from './LiveStatus'
import { useAction } from './useAction'

/** Tempel banyak link sekaligus. Nama dan foto diambil otomatis dari tiap link. */
export function BulkAdd({ categoryId, onDone }: { categoryId: number; onDone: () => void }) {
  const { run, error, pending } = useAction()
  const [text, setText] = useState('')
  const [summary, setSummary] = useState('')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setSummary('')
    await run(async () => {
      const result = await bulkAdd({ data: { categoryId, text } })
      if (!result.ok || !('summary' in result)) return result
      const { added, skipped, invalid, failed } = result.summary
      const parts = [`${added} barang ditambahkan`]
      if (skipped) parts.push(`${skipped} sudah ada`)
      if (invalid.length) parts.push(`${invalid.length} bukan link Shopee atau Tokopedia`)
      if (failed.length) parts.push(`${failed.length} tidak bisa diambil datanya`)
      const rest = [...invalid, ...failed]
      setSummary(
        `${parts.join(', ')}.${rest.length ? ' Link yang bermasalah tetap di kotak. Perbaiki, atau tambahkan lewat “Tambah barang”.' : ''}`,
      )
      setText(rest.join('\n'))
      return { ok: true as const }
    })
  }

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-3xl border bg-card p-4 shadow-xs">
      <label htmlFor={`bulk-${categoryId}`} className="text-label">
        Tempel link Shopee / Tokopedia (satu per baris, maksimal 20)
      </label>
      <textarea
        id={`bulk-${categoryId}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        required
        placeholder="https://s.shopee.co.id/…&#10;https://tk.tokopedia.com/…"
        className="min-h-32 w-full rounded-2xl border border-transparent bg-input/50 px-3 py-2 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring md:text-sm"
      />
      <LiveStatus message={summary} className="text-sm text-muted-foreground" />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending || !text.trim()}>
          {pending ? 'Mengambil data…' : 'Tambah semua'}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone} disabled={pending}>
          Tutup
        </Button>
      </div>
    </form>
  )
}
