import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  ArrowUpRight01Icon,
  Edit02Icon,
  Link04Icon,
  PlusSignIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { removeProduct, reorder, setOrder } from '@/lib/admin.functions'
import type { Category, Product } from '@/lib/catalog'
import { BulkAdd } from './BulkAdd'
import { ConfirmDelete } from './ConfirmDelete'
import { ProductForm } from './ProductForm'
import { useAction } from './useAction'
import { DRAG_STYLE, useDragReorder } from './useDragReorder'

type Props = { categories: Category[]; categoryId: number; products: Product[] }

export function ProductList({ categories, categoryId, products }: Props) {
  const { run, error, pending } = useAction()
  const [editing, setEditing] = useState<number | 'new' | 'bulk' | null>(null)
  const dragProps = useDragReorder(
    products.map((p) => p.id),
    (ids) => run(() => setOrder({ data: { table: 'product', ids } })),
  )
  const close = () => setEditing(null)

  return (
    <div className="grid grid-cols-1 gap-2 pt-3">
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
          <div
            key={product.id}
            {...dragProps(product.id)}
            className={`flex flex-wrap items-center gap-1 rounded-2xl bg-muted/50 py-1 pr-1 pl-3 sm:flex-nowrap ${DRAG_STYLE}`}
          >
            <span className="min-w-0 basis-full break-words py-2 pr-2 text-sm sm:flex-1 sm:basis-0">
              {product.name}
              {!product.active && <span className="text-muted-foreground"> · disembunyikan</span>}
              <span className="mt-0.5 block text-caption text-muted-foreground tabular-nums">
                {product.clicks} klik
                {product.linkStatus === 'ok' && ' · link aktif'}
                {product.linkStatus === 'broken' && (
                  <span className="text-destructive"> · link rusak</span>
                )}
              </span>
            </span>
            <span aria-hidden className="flex-1 sm:hidden" />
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
            {product.active && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Buka halaman ${product.name}`}
                render={<a href={`/p/${product.id}`} target="_blank" rel="noopener" />}
              >
                <HugeiconsIcon icon={ArrowUpRight01Icon} />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Ubah ${product.name}`}
              onClick={() => setEditing(product.id)}
            >
              <HugeiconsIcon icon={Edit02Icon} />
            </Button>
            <ConfirmDelete
              title={`Hapus “${product.name}”?`}
              description="Link dan fotonya ikut terhapus dan tidak bisa dikembalikan."
              action="Hapus barang"
              label={`Hapus ${product.name}`}
              disabled={pending}
              onConfirm={() => run(() => removeProduct({ data: product.id }))}
            />
          </div>
        ),
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {editing === 'new' && (
        <ProductForm categories={categories} categoryId={categoryId} onDone={close} />
      )}
      {editing === 'bulk' && <BulkAdd categoryId={categoryId} onDone={close} />}
      {(editing === null || typeof editing === 'number') && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button variant="outline" onClick={() => setEditing('new')}>
            <HugeiconsIcon icon={PlusSignIcon} />
            Tambah barang
          </Button>
          <Button variant="outline" onClick={() => setEditing('bulk')}>
            <HugeiconsIcon icon={Link04Icon} />
            Tempel banyak link
          </Button>
        </div>
      )}
    </div>
  )
}
