import { ArrowUpRight01Icon, Image01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef, useState } from 'react'
import type { Product } from '@/lib/catalog'
import { marketplaceOf } from '@/lib/link'
import { type GestureEvent, type GestureState, gesture, HOLD_MS } from './preview-gesture'

const CARD = { width: 232, height: 276, gap: 20, edge: 12 }
const LABEL = { shopee: 'Shopee', tokopedia: 'Tokopedia' }
const COLOR = { shopee: 'text-shopee', tokopedia: 'text-tokopedia' }

type Point = { x: number; y: number }

function place({ x, y }: Point): Point {
  const fitsRight = x + CARD.gap + CARD.width + CARD.edge <= window.innerWidth
  const left = fitsRight ? x + CARD.gap : x - CARD.gap - CARD.width
  return {
    x: Math.min(Math.max(left, CARD.edge), window.innerWidth - CARD.width - CARD.edge),
    y: Math.min(
      Math.max(y - CARD.height / 2, CARD.edge),
      window.innerHeight - CARD.height - CARD.edge,
    ),
  }
}

export function ProductRow({ product, index }: { product: Product; index: number }) {
  const [at, setAt] = useState<Point | null>(null)
  const [broken, setBroken] = useState(false)
  const state = useRef<GestureState>('idle')
  const origin = useRef<Point>({ x: 0, y: 0 })
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const send = (event: GestureEvent) => {
    state.current = gesture(state.current, event)
    if (state.current !== 'pressing') clearTimeout(timer.current)
    if (state.current !== 'previewing') setAt(null)
  }
  const marketplace = marketplaceOf(product.url)

  return (
    <li>
      <a
        href={product.url}
        target="_blank"
        rel="sponsored noopener"
        draggable={false}
        className="group flex min-h-16 touch-pan-y select-none items-baseline gap-3 border-b py-4 outline-none transition-colors [-webkit-touch-callout:none] hover:bg-card focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-ring active:bg-secondary sm:px-3"
        onPointerEnter={(e) =>
          e.pointerType === 'mouse' && setAt(place({ x: e.clientX, y: e.clientY }))
        }
        onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse') return
          origin.current = { x: e.clientX, y: e.clientY }
          send({ type: 'down' })
          clearTimeout(timer.current)
          timer.current = setTimeout(() => {
            send({ type: 'hold' })
            if (state.current !== 'previewing') return
            setAt({
              x: (window.innerWidth - CARD.width) / 2,
              y: (window.innerHeight - CARD.height) / 2,
            })
          }, HOLD_MS)
        }}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse') return setAt(place({ x: e.clientX, y: e.clientY }))
          send({
            type: 'move',
            distance: Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y),
          })
        }}
        onPointerUp={(e) => e.pointerType !== 'mouse' && send({ type: 'up' })}
        onPointerCancel={() => send({ type: 'cancel' })}
        onContextMenu={(e) => state.current !== 'idle' && e.preventDefault()}
        onClick={(e) => {
          if (state.current === 'suppress-click') e.preventDefault()
          send({ type: 'click' })
        }}
        onFocus={(e) => {
          if (!e.currentTarget.matches(':focus-visible')) return
          const box = e.currentTarget.getBoundingClientRect()
          setAt(place({ x: box.right - CARD.width - CARD.gap * 2, y: box.top + box.height / 2 }))
        }}
        onBlur={() => setAt(null)}
      >
        <span className="w-6 shrink-0 text-xs tabular-nums text-muted-foreground">
          {String(index + 1).padStart(2, '0')}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block break-words font-display text-xl leading-snug">
            {product.name}
          </span>
          {marketplace && (
            <span
              className={`mt-1 block text-[11px] font-semibold uppercase tracking-[0.16em] ${COLOR[marketplace]}`}
            >
              {LABEL[marketplace]}
            </span>
          )}
        </span>
        <HugeiconsIcon
          icon={ArrowUpRight01Icon}
          className="size-6 shrink-0 self-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand motion-reduce:transition-none"
          aria-hidden
        />
      </a>
      {at && (
        <div
          aria-hidden
          style={{ left: at.x, top: at.y, width: CARD.width }}
          className="preview-card pointer-events-none fixed z-50 -rotate-2 border bg-card p-2.5 pb-3 shadow-[0_18px_40px_-16px_rgb(40_25_10/0.45)]"
        >
          {product.image && !broken ? (
            <img
              src={`/img/${product.image}`}
              alt=""
              className="aspect-square w-full object-cover"
              onError={() => setBroken(true)}
            />
          ) : (
            <div className="grid aspect-square w-full place-items-center bg-muted text-muted-foreground">
              <span className="grid justify-items-center gap-2 text-xs">
                <HugeiconsIcon icon={Image01Icon} className="size-10" />
                Belum ada foto
              </span>
            </div>
          )}
          <p className="mt-2 truncate text-center font-display text-sm italic">{product.name}</p>
        </div>
      )}
    </li>
  )
}
