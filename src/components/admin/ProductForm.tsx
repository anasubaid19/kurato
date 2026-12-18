import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { fetchFromLink, saveProduct } from '@/lib/admin.functions'
import type { Category, Product } from '@/lib/catalog'
import { extractUrl } from '@/lib/link'
import { PhotoField } from './PhotoField'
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
  const [note, setNote] = useState(product?.note ?? '')
  const [price, setPrice] = useState(product?.price ?? '')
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
      if (!result.image) return setNotice('Fotonya tidak ditemukan. Upload foto manual, ya.')
      const bytes = Uint8Array.from(atob(result.image), (c) => c.charCodeAt(0))
      setPhoto(new File([bytes], 'foto'))
      setRemovePhoto(false)
      setNotice('Cek fotonya dulu. Kalau sudah benar, simpan.')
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
    form.set('note', note)
    form.set('price', price)
    if (photo) form.set('photo', photo)
    if (removePhoto) form.set('removePhoto', 'true')
    if (await run(() => saveProduct({ data: form }))) onDone()
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-3xl border bg-card p-4 shadow-xs">
      <Field className="gap-2">
        <FieldLabel htmlFor="url">Link Shopee / Tokopedia</FieldLabel>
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
      </Field>
      <Field className="gap-2">
        <FieldLabel htmlFor="name">Nama barang</FieldLabel>
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
      </Field>
      <Field className="gap-2">
        <FieldLabel htmlFor="category">Kategori</FieldLabel>
        <NativeSelect
          id="category"
          className="w-full"
          value={category}
          onChange={(e) => setCategory(Number(e.target.value))}
        >
          {categories.map((c) => (
            <NativeSelectOption key={c.id} value={c.id}>
              {c.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Field className="gap-2">
        <FieldLabel htmlFor="price">Harga (opsional)</FieldLabel>
        <Input
          id="price"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          maxLength={40}
          placeholder="mis. Rp50.000 atau Rp50rb–80rb"
        />
      </Field>
      <Field className="gap-2">
        <FieldLabel htmlFor="note">Catatan singkat (opsional)</FieldLabel>
        <Input
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={200}
          placeholder="mis. Sudah saya pakai 2 tahun, awet"
        />
      </Field>
      <PhotoField
        preview={preview}
        onPick={(file) => {
          setPhoto(file)
          setRemovePhoto(false)
        }}
        onRemove={() => (photo ? setPhoto(null) : setRemovePhoto(true))}
      />
      <Field orientation="horizontal" className="min-h-11">
        <FieldLabel htmlFor="active">Tampilkan di website</FieldLabel>
        <Switch id="active" checked={active} onCheckedChange={setActive} />
      </Field>
      {error && <FieldError>{error}</FieldError>}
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
