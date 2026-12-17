import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { fetchFromLink, saveProduct } from '@/lib/admin.functions'
import type { Category, Product } from '@/lib/catalog'
import { extractUrl } from '@/lib/link'
import { useAction } from './useAction'

type Props = {
  categories: Category[]
  categoryId: number
  product?: Product
  onDone: () => void
}

export function ProductForm({ categories, categoryId, product, onDone }: Props) {
  const { run, error, pending } = useAction()
  const [url, setUrl] = useState(product?.url ?? '')
  const [name, setName] = useState(product?.name ?? '')
  const [category, setCategory] = useState(categoryId)
  const [active, setActive] = useState(product?.active ?? true)
  const [photo, setPhoto] = useState<File | null>(null)
  const [removePhoto, setRemovePhoto] = useState(false)

  const objectUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo])
  useEffect(
    () => () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    },
    [objectUrl],
  )
  const current = product?.image && !removePhoto ? `/img/${product.image}` : null
  const preview = objectUrl ?? current

  const [notice, setNotice] = useState('')
  const [fetching, setFetching] = useState(false)

  async function fill() {
    setFetching(true)
    setNotice('')
    try {
      const result = await fetchFromLink({ data: url })
      if (!result.ok) return setNotice(result.error)
      if (!('image' in result)) return
      if (result.title && !name.trim()) setName(result.title)
      if (!result.image) return setNotice('Fotonya tidak dapat, upload foto manual ya.')
      const bytes = Uint8Array.from(atob(result.image), (c) => c.charCodeAt(0))
      setPhoto(new File([bytes], 'foto'))
      setRemovePhoto(false)
      setNotice('Cek dulu fotonya sudah benar, baru simpan.')
    } catch {
      setNotice('Tidak bisa terhubung ke server. Coba lagi.')
    } finally {
      setFetching(false)
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const form = new FormData()
    if (product) form.set('id', String(product.id))
    form.set('categoryId', String(category))
    form.set('name', name)
    form.set('url', extractUrl(url) ?? url.trim())
    form.set('active', String(active))
    if (photo) form.set('photo', photo)
    if (removePhoto) form.set('removePhoto', 'true')
    if (await run(() => saveProduct({ data: form }))) onDone()
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-xl border bg-card p-4">
      <div className="grid gap-2">
        <Label htmlFor="url">Link Shopee / Tokopedia</Label>
        <Input
          id="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Tempel link atau teks share"
          required
        />
        <Button type="button" variant="outline" onClick={fill} disabled={!url || fetching}>
          {fetching ? 'Mengambil…' : 'Ambil dari link'}
        </Button>
        {notice && (
          <p role="status" className="text-sm text-muted-foreground">
            {notice}
          </p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="name">Nama barang</Label>
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="category">Kategori</Label>
        <select
          id="category"
          value={category}
          onChange={(e) => setCategory(Number(e.target.value))}
          className="h-10 rounded-md border border-input bg-transparent px-3 text-base"
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="photo">Foto (JPG, PNG, WebP, maks 5 MB)</Label>
        {preview && (
          <img src={preview} alt="Pratinjau foto" className="size-28 rounded-md object-cover" />
        )}
        <Input
          id="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            setPhoto(e.target.files?.[0] ?? null)
            setRemovePhoto(false)
          }}
        />
        {current && !photo && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setRemovePhoto(true)}>
            Hapus foto ini
          </Button>
        )}
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
          className="size-5 accent-(--brand)"
        />
        Tampilkan di website
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending || fetching}>
          {pending ? 'Menyimpan…' : 'Simpan'}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone} disabled={pending}>
          Batal
        </Button>
      </div>
    </form>
  )
}
