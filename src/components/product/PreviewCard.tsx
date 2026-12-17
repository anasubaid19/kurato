import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { type ReactNode, useEffect } from 'react'

// Sedikit di atas redaman kritis: mengejar cursor dengan cepat, tanpa memantul.
const FOLLOW = { stiffness: 700, damping: 40, mass: 0.5 }

type Props = {
  at: { x: number; y: number }
  width: number
  children: ReactNode
}

/** Kartu preview yang mengikuti `at` dengan spring. Saat baru muncul, langsung di posisinya. */
export function PreviewCard({ at, width, children }: Props) {
  const reduceMotion = useReducedMotion()
  const x = useMotionValue(at.x)
  const y = useMotionValue(at.y)
  const springX = useSpring(x, FOLLOW)
  const springY = useSpring(y, FOLLOW)
  useEffect(() => {
    x.set(at.x)
    y.set(at.y)
  }, [at, x, y])

  return (
    <motion.div
      aria-hidden
      data-preview-card=""
      className="pointer-events-none fixed top-0 left-0 z-50"
      style={{ width, x: reduceMotion ? x : springX, y: reduceMotion ? y : springY }}
    >
      {/* Animasi muncul di elemen dalam, supaya scale-nya tidak bentrok dengan transform posisi. */}
      <div className="animate-in rounded-3xl bg-popover p-2 pb-3 text-popover-foreground shadow-xl ring-1 ring-foreground/5 fade-in-0 zoom-in-95 [animation-duration:200ms] motion-reduce:animate-none dark:ring-foreground/10">
        {children}
      </div>
    </motion.div>
  )
}
