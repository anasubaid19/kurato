import { Share08Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'

type Props = {
  title: string
  /** Alamat yang dibagikan (boleh relatif). Default: halaman ini. */
  path?: string
  /** Hanya ikon, untuk baris daftar. Pesan status tetap dibacakan pembaca layar. */
  compact?: boolean
}

const COPIED = 'Link tersalin'
// Ikon bergantian: scale 0.25 ke 1, opacity, blur 4px ke 0. Reduced motion: hanya opacity.
const swap = (visible: boolean) =>
  `col-start-1 row-start-1 size-full transition-[opacity,scale,filter] duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-opacity ${
    visible
      ? 'scale-100 opacity-100 blur-0'
      : 'scale-[0.25] opacity-0 blur-[4px] motion-reduce:scale-100 motion-reduce:blur-0'
  }`

/** Bagikan halaman ini lewat menu share bawaan perangkat, atau salin link kalau tidak ada. */
export function ShareButton({ title, path, compact }: Props) {
  const [message, setMessage] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const copied = message === COPIED
  useEffect(() => () => clearTimeout(timer.current), [])

  const say = (text: string) => {
    setMessage(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMessage(''), 2500)
  }

  async function share() {
    const url = path ? new URL(path, window.location.origin).href : window.location.href
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url })
        return
      } catch (error) {
        // Pengguna menutup menu share: bukan kesalahan.
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      say(COPIED)
    } catch {
      say('Tidak bisa menyalin. Salin dari address bar, ya.')
    }
  }

  const icons = (
    <span aria-hidden className="relative grid size-4.5 place-items-center sm:size-4">
      <HugeiconsIcon icon={Share08Icon} strokeWidth={2} className={swap(!copied)} />
      <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} className={swap(copied)} />
    </span>
  )

  if (compact)
    return (
      <>
        <Button
          variant="outline"
          size="icon"
          aria-label={`Bagikan ${title}`}
          className="shrink-0 bg-card"
          onClick={share}
        >
          {icons}
        </Button>
        <p role="status" className="sr-only">
          {message}
        </p>
      </>
    )

  return (
    <div className="flex items-center gap-3">
      <Button variant="outline" className="h-11 sm:h-9" onClick={share}>
        {icons}
        Bagikan
      </Button>
      <p role="status" className="text-caption text-muted-foreground">
        {message}
      </p>
    </div>
  )
}
