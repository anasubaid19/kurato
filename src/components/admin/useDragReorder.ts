import { useState } from 'react'

/** Urutan baru setelah `id` dipindah ke posisi `targetId`. Mengembalikan null kalau tidak berubah. */
export function moveBefore(ids: number[], id: number, targetId: number): number[] | null {
  const from = ids.indexOf(id)
  const to = ids.indexOf(targetId)
  if (from < 0 || to < 0 || from === to) return null
  const next = ids.filter((x) => x !== id)
  next.splice(to, 0, id)
  return next
}

/**
 * Seret-lepas untuk mengurutkan (HTML5 drag and drop, hanya pointer mouse).
 * Tombol naik/turun tetap ada untuk keyboard dan layar sentuh.
 */
export function useDragReorder(ids: number[], commit: (next: number[]) => void) {
  const [dragging, setDragging] = useState<number | null>(null)
  const [over, setOver] = useState<number | null>(null)
  const reset = () => {
    setDragging(null)
    setOver(null)
  }

  return (id: number) => ({
    draggable: true,
    'data-dragging': dragging === id,
    'data-over': over === id && dragging !== null && dragging !== id,
    onDragStart: (event: React.DragEvent) => {
      event.stopPropagation()
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', String(id))
      setDragging(id)
    },
    onDragOver: (event: React.DragEvent) => {
      if (dragging === null) return
      event.preventDefault()
      event.stopPropagation()
      setOver(id)
    },
    onDrop: (event: React.DragEvent) => {
      if (dragging === null) return
      event.preventDefault()
      event.stopPropagation()
      const next = moveBefore(ids, dragging, id)
      reset()
      if (next) commit(next)
    },
    onDragEnd: reset,
  })
}

export const DRAG_STYLE =
  'data-[dragging=true]:opacity-40 data-[over=true]:ring-2 data-[over=true]:ring-ring'
