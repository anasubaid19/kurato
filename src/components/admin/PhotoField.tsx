// Diadaptasi dari File Upload Field Input, Opensource UI (MIT, Bidyut Kundu): https://opensourceui.in
import { ImageAdd02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { photoError } from '@/lib/photo'

type Props = {
  preview: string | null
  onPick: (file: File) => void
  onRemove: () => void
}

export function PhotoField({ preview, onPick, onRemove }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  function pick(file: File | undefined) {
    if (!file) return
    const problem = photoError(file)
    setError(problem ?? '')
    if (!problem) onPick(file)
  }

  return (
    <Field className="gap-2">
      <FieldLabel htmlFor="photo">Foto</FieldLabel>
      <label
        htmlFor="photo"
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          pick(e.dataTransfer.files[0])
        }}
        className={`group relative grid min-h-48 w-full cursor-pointer place-items-center overflow-hidden rounded-2xl border border-dashed p-4 text-center transition-colors duration-fast has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring ${
          dragging ? 'border-foreground bg-muted' : 'bg-muted/40 hover:bg-muted'
        }`}
      >
        <input
          ref={input}
          id="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-invalid={!!error}
          aria-describedby={error ? 'photo-error' : 'photo-hint'}
          onChange={(e) => {
            pick(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        {preview ? (
          <img
            src={preview}
            alt="Pratinjau foto"
            className="max-h-56 rounded-xl object-contain outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
          />
        ) : (
          <span className="grid justify-items-center gap-3">
            <span className="grid size-12 place-items-center rounded-xl border bg-card text-muted-foreground shadow-xs transition-colors duration-fast group-hover:text-foreground">
              <HugeiconsIcon icon={ImageAdd02Icon} className="size-6" aria-hidden />
            </span>
            <span className="text-label">
              {dragging
                ? 'Lepas untuk pakai foto ini'
                : 'Seret foto ke sini, atau klik untuk pilih'}
            </span>
          </span>
        )}
      </label>
      {error ? (
        <FieldError id="photo-error">{error}</FieldError>
      ) : (
        <p id="photo-hint" className="text-xs text-muted-foreground">
          JPG, PNG, atau WebP. Maksimal 5&nbsp;MB.
        </p>
      )}
      {preview && (
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
            Ganti foto
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setError('')
              onRemove()
            }}
          >
            Hapus foto
          </Button>
        </div>
      )}
    </Field>
  )
}
