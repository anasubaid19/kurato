'use client'

import { ComputerSettingsIcon, Moon02Icon, Sun01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useTheme } from 'next-themes'
import React from 'react'
import { cn } from '@/lib/utils'

const THEME_OPTIONS = [
  {
    icon: <HugeiconsIcon icon={ComputerSettingsIcon} strokeWidth={2} />,
    value: 'system',
    label: 'Tema sistem',
  },
  {
    icon: <HugeiconsIcon icon={Sun01Icon} strokeWidth={2} />,
    value: 'light',
    label: 'Tema terang',
  },
  {
    icon: <HugeiconsIcon icon={Moon02Icon} strokeWidth={2} />,
    value: 'dark',
    label: 'Tema gelap',
  },
]

export function ToggleTheme() {
  const { theme, setTheme } = useTheme()
  const reduceMotion = useReducedMotion()

  const [isMounted, setIsMounted] = React.useState(false)

  React.useEffect(() => {
    setIsMounted(true)
  }, [])

  if (!isMounted) {
    return <div className="flex h-11 w-33" />
  }

  return (
    <motion.fieldset
      animate={{ opacity: 1 }}
      aria-label="Tema"
      className="inline-flex min-w-0 items-center"
      initial={{ opacity: 0 }}
      key={String(isMounted)}
      transition={{ duration: 0.3 }}
    >
      {THEME_OPTIONS.map((option) => (
        <button
          aria-label={option.label}
          aria-pressed={theme === option.value}
          className={cn(
            'relative flex size-11 cursor-pointer items-center justify-center rounded-md',
            '[&>svg]:size-3.5',
            theme === option.value
              ? 'text-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
          key={option.value}
          onClick={() => setTheme(option.value)}
          type="button"
        >
          {theme === option.value && (
            <motion.div
              className="absolute inset-2 rounded-md border border-muted-foreground/50"
              layoutId="theme-option"
              transition={
                reduceMotion ? { duration: 0 } : { type: 'spring', bounce: 0.1, duration: 0.75 }
              }
            />
          )}
          {option.icon}
        </button>
      ))}
    </motion.fieldset>
  )
}
