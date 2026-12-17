import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  Delete02Icon,
  Edit02Icon,
  PlusSignIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { removeProduct, reorder } from '@/lib/admin.functions'
import type { Category, Product } from '@/lib/catalog'
import { ProductForm } from './ProductForm'
import { useAction } from './useAction'

type Props = { categories: Category[]; categoryId: number; products: Product[] }

export function ProductList({ categories, categoryId, products }: Props) {
  const { run, error, pending } = useAction()
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const close = () => setEditing(null)

  return (
    <div className="grid gap-2 pt-3">
      {products.map((product, i) =>
        editing === product.id ? (
          <ProductForm
            key={product.id}
            categories={categories}
            categoryId={categoryId}
            product={product}
            onDone={close}
          />
        ) : (
          <div key={product.id} className="flex items-center gap-1 rounded-lg bg-secondary/60 pl-3">
            <span className="min-w-0 flex-1 truncate text-sm">
              {product.name}
              {!product.active && <span className="text-muted-foreground"> · disembunyikan</span>}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Naikkan ${product.name}`}
              disabled={pending || i === 0}
              onClick={() =>
                run(() => reorder({ data: { table: 'product', id: product.id, dir: -1 } }))
              }
            >
              <HugeiconsIcon icon={ArrowUp01Icon} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Turunkan ${product.name}`}
              disabled={pending || i === products.length - 1}
              onClick={() =>
                run(() => reorder({ data: { table: 'product', id: product.id, dir: 1 } }))
              }
            >
              <HugeiconsIcon icon={ArrowDown01Icon} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Ubah ${product.name}`}
              onClick={() => setEditing(product.id)}
            >
              <HugeiconsIcon icon={Edit02Icon} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Hapus ${product.name}`}
              disabled={pending}
              onClick={() =>
                confirm(`Hapus "${product.name}"?`) &&
                run(() => removeProduct({ data: product.id }))
              }
            >
              <HugeiconsIcon icon={Delete02Icon} />
            </Button>
          </div>
        ),
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {editing === 'new' ? (
        <ProductForm categories={categories} categoryId={categoryId} onDone={close} />
      ) : (
        <Button variant="outline" onClick={() => setEditing('new')}>
          <HugeiconsIcon icon={PlusSignIcon} />
          Tambah barang
        </Button>
      )}
    </div>
  )
}
