import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { Moon, Sun } from 'lucide-react'
import { MotionIconButton } from '@/components/motion/MotionIconControl'
import { useApp } from '@/store/app-store'
import type { SchemeMode } from '@/types'
import { useI18n } from '@/lib/i18n'

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>
    finished: Promise<void>
  }
}

const SWITCH_DURATION = 1100

export function ThemeToggle() {
  const { settings, updateAppearance } = useApp()
  const { t } = useI18n()
  const busy = useRef(false)
  const [isDark, setIsDark] = useState(
    () => typeof document !== 'undefined' && document.documentElement.dataset.scheme === 'dark',
  )

  useEffect(() => {
    setIsDark(document.documentElement.dataset.scheme === 'dark')
  }, [settings.appearance])

  function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
    if (busy.current) return
    const currentIsDark = document.documentElement.dataset.scheme === 'dark'
    const to: SchemeMode = currentIsDark ? 'light' : 'dark'
    const apply = () => {
      flushSync(() => {
        updateAppearance({ scheme: to })
        setIsDark(to === 'dark')
      })
      document.documentElement.dataset.scheme = to
    }

    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !(document as ViewTransitionDocument).startViewTransition
    ) {
      apply()
      return
    }

    const doc = document as ViewTransitionDocument
    const rect = event.currentTarget.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )
    const root = document.documentElement
    root.style.setProperty('--vt-x', `${x}px`)
    root.style.setProperty('--vt-y', `${y}px`)
    root.style.setProperty('--vt-r', '0px')

    busy.current = true
    const transition = doc.startViewTransition(apply)
    transition.ready
      .then(() => {
        const reveal = root.animate(
          [
            { clipPath: `circle(0px at ${x}px ${y}px)` },
            { clipPath: `circle(${radius}px at ${x}px ${y}px)` },
          ],
          {
            duration: SWITCH_DURATION,
            easing: 'cubic-bezier(0.32, 0.12, 0.2, 1)',
            fill: 'forwards',
            pseudoElement: '::view-transition-new(root)',
          },
        )
        return reveal.finished
      })
      .then(() => {
        root.style.setProperty('--vt-r', `${radius}px`)
      })
      .catch(() => {})
    transition.finished.finally(() => {
      root.style.setProperty('--vt-r', `${radius}px`)
      busy.current = false
    })
  }

  return (
    <MotionIconButton
      onClick={toggleTheme}
      effect="theme"
      interaction="pop"
      className="glass-tile flex size-10 items-center justify-center rounded-full text-fg-muted transition-colors hover:text-fg"
      aria-label={isDark ? t('header.lightMode') : t('header.darkMode')}
      title={isDark ? t('header.lightMode') : t('header.darkMode')}
      icon={
        isDark ? (
          <Sun className="size-[17px]" strokeWidth={1.8} />
        ) : (
          <Moon className="size-[17px]" strokeWidth={1.8} />
        )
      }
    />
  )
}
