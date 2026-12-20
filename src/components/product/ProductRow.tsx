import { ArrowUpRight01Icon, Image01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useSearch } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from '@/components/ui/item'
import type { PublicProduct } from '@/lib/public.functions'
import { goHref } from '@/lib/ref'
import { PreviewCard } from './PreviewCard'
import { type GestureEvent, type GestureState, gesture, HOLD_MS } from './preview-gesture'
import { ShareButton } from './ShareButton'

const CARD = { width: 232, height: 276, gap: 20, edge: 12 }
const LABEL = { shopee: 'Shopee', tokopedia: 'Tokopedia' }
const NEW_DAYS = 7
const isNew = (createdAt: number) =>
  createdAt > 0 && Date.now() / 1000 - createdAt < NEW_DAYS * 24 * 60 * 60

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

export function ProductRow({ product, index }: { product: PublicProduct; index: number }) {
  const { ref } = useSearch({ strict: false })
  const [at, setAt] = useState<Point | null>(null)
  const [broken, setBroken] = useState(false)
  const state = useRef<GestureState>('idle')
  const origin = useRef<Point>({ x: 0, y: 0 })
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  // WCAG 1.4.13: preview bisa ditutup dengan Escape, dan tetap tertutup sampai pointer/fokus pergi.
  const dismissed = useRef(false)
  const visible = at !== null
  useEffect(() => {
    if (!visible) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      dismissed.current = true
      setAt(null)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [visible])

  const send = (event: GestureEvent) => {
    state.current = gesture(state.current, event)
    if (state.current !== 'pressing') clearTimeout(timer.current)
    if (state.current !== 'previewing') setAt(null)
  }
  const { marketplace } = product

  return (
    <li className="flex items-center gap-2">
      <Item
        variant="outline"
        render={
          <a
            href={goHref(product.id, ref)}
            target="_blank"
            rel="sponsored noopener"
            draggable={false}
            className="min-h-16 min-w-0 flex-1 touch-pan-y flex-nowrap select-none bg-card shadow-xs [-webkit-touch-callout:none] active:bg-muted"
            onPointerEnter={(e) =>
              e.pointerType === 'mouse' && setAt(place({ x: e.clientX, y: e.clientY }))
            }
            onPointerLeave={(e) => {
              if (e.pointerType !== 'mouse') return
              dismissed.current = false
              setAt(null)
            }}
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
              if (e.pointerType === 'mouse')
                return dismissed.current ? undefined : setAt(place({ x: e.clientX, y: e.clientY }))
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
              setAt(
                place({ x: box.right - CARD.width - CARD.gap * 2, y: box.top + box.height / 2 }),
              )
            }}
            onBlur={() => {
              dismissed.current = false
              setAt(null)
            }}
          />
        }
      >
        <ItemMedia className="w-6 text-mono text-muted-foreground tabular-nums">
          {String(index + 1).padStart(2, '0')}
        </ItemMedia>
        <ItemContent className="min-w-0 items-start gap-1.5">
          <ItemTitle className="line-clamp-none w-auto text-label break-words">
            {product.name}
          </ItemTitle>
          {product.note && (
            <p className="text-caption text-pretty break-words text-muted-foreground">
              {product.note}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            {isNew(product.createdAt) && <Badge>Baru</Badge>}
            {marketplace && <Badge variant="secondary">{LABEL[marketplace]}</Badge>}
            {product.price && (
              <span className="text-caption tabular-nums text-muted-foreground">
                {product.price}
              </span>
            )}
          </div>
        </ItemContent>
        <ItemActions>
          <HugeiconsIcon
            icon={ArrowUpRight01Icon}
            strokeWidth={2}
            className="size-5 text-muted-foreground transition-transform duration-fast group-hover/item:translate-x-0.5 group-hover/item:-translate-y-0.5 motion-reduce:transition-none"
            aria-hidden
          />
        </ItemActions>
      </Item>
      <ShareButton compact title={product.name} path={`/p/${product.id}`} />
      {at && (
        <PreviewCard at={at} width={CARD.width}>
          {product.image && !broken ? (
            <img
              src={`/img/${product.image}`}
              alt=""
              loading="lazy"
              decoding="async"
              className="aspect-square w-full rounded-2xl object-cover"
              onError={() => setBroken(true)}
            />
          ) : (
            <div className="grid aspect-square w-full place-items-center rounded-2xl bg-muted text-muted-foreground">
              <span className="grid justify-items-center gap-2 text-xs">
                <HugeiconsIcon icon={Image01Icon} className="size-10" />
                Belum ada foto
              </span>
            </div>
          )}
          <p className="mt-2.5 truncate px-2 text-center text-label">{product.name}</p>
        </PreviewCard>
      )}
    </li>
  )
}
