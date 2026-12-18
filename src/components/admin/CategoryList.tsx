import {
  ArrowDown01Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  Edit02Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import type { Result } from '@/lib/admin.functions'
import { checkLinks, removeCategory, reorder, saveCategory, setOrder } from '@/lib/admin.functions'
import type { Category, Product } from '@/lib/catalog'
import { iconFor } from '@/lib/category-icons'
import { ConfirmDelete } from './ConfirmDelete'
import { IconPicker } from './IconPicker'
import { ProductList } from './ProductList'
import { useAction } from './useAction'
import { DRAG_STYLE, useDragReorder } from './useDragReorder'

type CategoryWithProducts = Category & { products: Product[] }

export function CategoryList({ categories }: { categories: CategoryWithProducts[] }) {
  const { run, error, pending } = useAction()
  const [name, setName] = useState('')
  const [icon, setIcon] = useState<string | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const [renaming, setRenaming] = useState<{
    id: number
    name: string
    icon: string | null
  } | null>(null)
  // Kategori asal aksi terakhir, supaya error tampil di kartunya. null = form tambah.
  const [actingOn, setActingOn] = useState<number | null>(null)
  const [checkNote, setCheckNote] = useState('')
  const dragProps = useDragReorder(
    categories.map((c) => c.id),
    (ids) => act(null, () => setOrder({ data: { table: 'category', ids } })),
  )

  async function check() {
    setCheckNote('')
    await act(null, async () => {
      const result = await checkLinks()
      if (!result.ok || !('summary' in result)) return result
      const { active, broken, unknown } = result.summary
      setCheckNote(`${active} link aktif, ${broken} rusak, ${unknown} tidak bisa dipastikan.`)
      return { ok: true as const }
    })
  }

  function act(id: number | null, action: () => Promise<Result>): Promise<boolean> {
    setActingOn(id)
    return run(action)
  }

  async function add(event: React.FormEvent) {
    event.preventDefault()
    if (await act(null, () => saveCategory({ data: { name, icon } }))) {
      setName('')
      setIcon(null)
    }
  }
  async function rename(event: React.FormEvent) {
    event.preventDefault()
    if (renaming && (await act(renaming.id, () => saveCategory({ data: renaming }))))
      setRenaming(null)
  }

  const errorInCard = categories.some((category) => category.id === actingOn)
  const errorMessage = error && (
    <p role="alert" className="text-sm text-destructive">
      {error}
    </p>
  )

  return (
    <div className="grid grid-cols-1 gap-3">
      <form onSubmit={add} className="grid gap-3 rounded-3xl border bg-card p-3 shadow-xs">
        <div className="flex gap-2">
          <Input
            aria-label="Nama kategori baru"
            placeholder="Kategori baru, mis. Alat Dapur"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Button type="submit" disabled={pending}>
            Tambah
          </Button>
        </div>
        <IconPicker name="new-category-icon" value={icon} onChange={setIcon} />
      </form>
      {categories.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={check} disabled={pending}>
            {pending && actingOn === null ? 'Memeriksa…' : 'Cek semua link'}
          </Button>
          {checkNote && (
            <p role="status" className="text-sm text-muted-foreground">
              {checkNote}
            </p>
          )}
        </div>
      )}
      {!errorInCard && errorMessage}
      {categories.length === 0 && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Belum ada kategori</EmptyTitle>
            <EmptyDescription>
              Buat satu dulu, misalnya Alat Dapur. Setelah itu kamu bisa menambah barang di
              dalamnya.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {categories.map((category, i) => (
        <section key={category.id} className="rounded-3xl border bg-card p-3 shadow-xs">
          {renaming?.id === category.id ? (
            <form onSubmit={rename} className="grid gap-3">
              <div className="flex flex-wrap gap-2">
                <Input
                  aria-label="Nama kategori"
                  value={renaming.name}
                  onChange={(e) => setRenaming({ ...renaming, name: e.target.value })}
                  required
                />
                <Button type="submit" disabled={pending}>
                  Simpan
                </Button>
                <Button type="button" variant="ghost" onClick={() => setRenaming(null)}>
                  Batal
                </Button>
              </div>
              <IconPicker
                name={`category-icon-${category.id}`}
                value={renaming.icon}
                onChange={(key) => setRenaming({ ...renaming, icon: key })}
              />
            </form>
          ) : (
            <div
              {...dragProps(category.id)}
              className={`flex flex-wrap items-center gap-1 rounded-2xl sm:flex-nowrap ${DRAG_STYLE}`}
            >
              <button
                type="button"
                aria-expanded={open === category.id}
                onClick={() => setOpen(open === category.id ? null : category.id)}
                className="flex min-h-11 min-w-0 basis-full items-center gap-2 rounded-2xl px-2 text-left text-label outline-none focus-visible:ring-3 focus-visible:ring-ring sm:flex-1 sm:basis-0"
              >
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  strokeWidth={2}
                  aria-hidden
                  className={`size-4 shrink-0 text-muted-foreground transition-transform duration-fast motion-reduce:transition-none ${open === category.id ? 'rotate-90' : ''}`}
                />
                <HugeiconsIcon
                  icon={iconFor(category.icon)}
                  strokeWidth={2}
                  aria-hidden
                  className="size-5 shrink-0"
                />
                <span className="min-w-0 break-words">{category.name}</span>
                <Badge variant="secondary" className="tabular-nums">
                  {category.products.length}
                </Badge>
              </button>
              <div className="ml-auto flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Naikkan ${category.name}`}
                  disabled={pending || i === 0}
                  onClick={() =>
                    act(category.id, () =>
                      reorder({ data: { table: 'category', id: category.id, dir: -1 } }),
                    )
                  }
                >
                  <HugeiconsIcon icon={ArrowUp01Icon} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Turunkan ${category.name}`}
                  disabled={pending || i === categories.length - 1}
                  onClick={() =>
                    act(category.id, () =>
                      reorder({ data: { table: 'category', id: category.id, dir: 1 } }),
                    )
                  }
                >
                  <HugeiconsIcon icon={ArrowDown01Icon} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Ubah nama ${category.name}`}
                  onClick={() =>
                    setRenaming({ id: category.id, name: category.name, icon: category.icon })
                  }
                >
                  <HugeiconsIcon icon={Edit02Icon} />
                </Button>
                <ConfirmDelete
                  title={`Hapus kategori “${category.name}”?`}
                  description={
                    category.products.length > 0
                      ? `Kategori ini berisi ${category.products.length} barang. Semua barang beserta foto dan link-nya ikut terhapus dan tidak bisa dikembalikan.`
                      : 'Kategori yang dihapus tidak bisa dikembalikan.'
                  }
                  action={category.products.length > 0 ? 'Hapus beserta isinya' : 'Hapus kategori'}
                  label={`Hapus ${category.name}`}
                  disabled={pending}
                  onConfirm={() =>
                    act(category.id, () =>
                      removeCategory({ data: { id: category.id, withProducts: true } }),
                    )
                  }
                />
              </div>
            </div>
          )}
          {actingOn === category.id && errorMessage && <div className="pt-2">{errorMessage}</div>}
          {open === category.id && (
            <ProductList
              categories={categories}
              categoryId={category.id}
              products={category.products}
            />
          )}
        </section>
      ))}
    </div>
  )
}
