import { ArrowDown01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useRef, useState } from 'react'
import { CATEGORY_ICONS, type CategoryIconKey, iconFor } from '@/lib/category-icons'

type Props = { name: string; value: string | null; onChange: (key: CategoryIconKey) => void }

const entries = Object.entries(CATEGORY_ICONS) as [
  CategoryIconKey,
  (typeof CATEGORY_ICONS)[CategoryIconKey],
][]

/** Pilih ikon kategori. Ringkas: tombol menampilkan ikon terpilih, daftar terbuka saat diklik. */
export function IconPicker({ name, value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const label =
    value && value in CATEGORY_ICONS ? CATEGORY_ICONS[value as CategoryIconKey].label : 'Belanja'
  const panelId = `${name}-panel`

  return (
    <div className="grid min-w-0 gap-2">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-fit items-center gap-2 rounded-2xl border bg-card py-1 pr-3 pl-1 text-label outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
      >
        <span className="flex size-9 items-center justify-center rounded-xl bg-muted">
          <HugeiconsIcon icon={iconFor(value)} strokeWidth={2} className="size-5" aria-hidden />
        </span>
        <span>Ikon: {label}</span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          strokeWidth={2}
          aria-hidden
          className={`size-4 text-muted-foreground transition-transform duration-fast motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <fieldset id={panelId} className="min-w-0">
          <legend className="sr-only">Pilih ikon</legend>
          <div className="flex flex-wrap gap-1">
            {entries.map(([key, { label: iconLabel, icon }]) => (
              <label
                key={key}
                title={iconLabel}
                className="relative flex size-11 cursor-pointer items-center justify-center rounded-2xl border bg-card text-muted-foreground transition-colors duration-fast hover:bg-accent has-checked:border-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:ring-3 has-focus-visible:ring-ring has-checked:hover:bg-foreground"
              >
                <input
                  type="radio"
                  name={name}
                  value={key}
                  checked={value === key}
                  onChange={() => {
                    onChange(key)
                    setOpen(false)
                    // Radio yang fokus ikut hilang saat panel menutup; kembalikan fokus ke pemicu.
                    trigger.current?.focus()
                  }}
                  className="sr-only"
                />
                <HugeiconsIcon icon={icon} strokeWidth={2} className="size-5" aria-hidden />
                <span className="sr-only">{iconLabel}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  )
}
