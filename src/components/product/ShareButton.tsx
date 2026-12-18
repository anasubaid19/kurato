import { Share08Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'

type Props = { title: string }

/** Bagikan halaman ini lewat menu share bawaan perangkat, atau salin link kalau tidak ada. */
export function ShareButton({ title }: Props) {
  const [message, setMessage] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const say = (text: string) => {
    setMessage(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMessage(''), 2500)
  }

  async function share() {
    const url = window.location.href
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
      say('Link tersalin')
    } catch {
      say('Tidak bisa menyalin. Salin dari address bar, ya.')
    }
  }

  return (
    <div className="flex items-center gap-3">
      <Button variant="outline" onClick={share}>
        <HugeiconsIcon
          icon={message === 'Link tersalin' ? Tick02Icon : Share08Icon}
          strokeWidth={2}
          aria-hidden
        />
        Bagikan
      </Button>
      <p role="status" className="text-caption text-muted-foreground">
        {message}
      </p>
    </div>
  )
}
