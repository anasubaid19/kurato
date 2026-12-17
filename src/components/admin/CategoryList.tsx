import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  Delete02Icon,
  Edit02Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { removeCategory, reorder, saveCategory } from '@/lib/admin.functions'
import type { Category, Product } from '@/lib/catalog'
import { ProductList } from './ProductList'
import { useAction } from './useAction'

type CategoryWithProducts = Category & { products: Product[] }

export function CategoryList({ categories }: { categories: CategoryWithProducts[] }) {
  const { run, error, pending } = useAction()
  const [name, setName] = useState('')
  const [open, setOpen] = useState<number | null>(null)
  const [renaming, setRenaming] = useState<{ id: number; name: string } | null>(null)

  async function add(event: React.FormEvent) {
    event.preventDefault()
    if (await run(() => saveCategory({ data: { name } }))) setName('')
  }
  async function rename(event: React.FormEvent) {
    event.preventDefault()
    if (renaming && (await run(() => saveCategory({ data: renaming })))) setRenaming(null)
  }

  return (
    <div className="grid gap-3">
      <form onSubmit={add} className="flex gap-2">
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
      </form>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {categories.map((category, i) => (
        <section key={category.id} className="rounded-xl border bg-card p-3">
          {renaming?.id === category.id ? (
            <form onSubmit={rename} className="flex gap-2">
              <Input
                aria-label="Nama kategori"
                value={renaming.name}
                onChange={(e) => setRenaming({ id: category.id, name: e.target.value })}
                required
              />
              <Button type="submit" disabled={pending}>
                Simpan
              </Button>
              <Button type="button" variant="ghost" onClick={() => setRenaming(null)}>
                Batal
              </Button>
            </form>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-expanded={open === category.id}
                onClick={() => setOpen(open === category.id ? null : category.id)}
                className="min-h-11 min-w-0 flex-1 truncate text-left font-display text-xl"
              >
                {category.name}
                <span className="ml-2 font-sans text-xs text-muted-foreground">
                  {category.products.length}
                </span>
              </button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Naikkan ${category.name}`}
                disabled={pending || i === 0}
                onClick={() =>
                  run(() => reorder({ data: { table: 'category', id: category.id, dir: -1 } }))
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
                  run(() => reorder({ data: { table: 'category', id: category.id, dir: 1 } }))
                }
              >
                <HugeiconsIcon icon={ArrowDown01Icon} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Ubah nama ${category.name}`}
                onClick={() => setRenaming({ id: category.id, name: category.name })}
              >
                <HugeiconsIcon icon={Edit02Icon} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Hapus ${category.name}`}
                disabled={pending}
                onClick={() =>
                  confirm(`Hapus kategori "${category.name}"?`) &&
                  run(() => removeCategory({ data: category.id }))
                }
              >
                <HugeiconsIcon icon={Delete02Icon} />
              </Button>
            </div>
          )}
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
