import { useEffect, useRef } from 'react'
import { resolveClockDisplayData } from '@/lib/model/widgets/clock-display'
import { useI18n } from '@/lib/i18n'
import { useApp } from '@/store/app-store'
import { ClockDisplayStage } from './components/clock-display/stage'

export function ClockDisplayFullscreen() {
  const { tools, dataReady } = useApp()
  const { t } = useI18n()
  const panelRef = useRef<HTMLDivElement>(null)
  const data = resolveClockDisplayData(tools)

  useEffect(() => {
    if (!dataReady) return
    panelRef.current?.focus({ preventScroll: true })

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        event.preventDefault()
        panelRef.current?.focus({ preventScroll: true })
      }
    }
    const handleFocusIn = (event: FocusEvent) => {
      if (event.target instanceof Node && !panelRef.current?.contains(event.target)) {
        panelRef.current?.focus({ preventScroll: true })
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('focusin', handleFocusIn)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('focusin', handleFocusIn)
    }
  }, [dataReady])

  if (!dataReady) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-[80] flex h-svh w-screen items-center justify-center bg-[var(--wallpaper-fallback,#0f1115)] text-sm text-white/70"
      >
        {t('widgets.clockFullscreen.loading')}
      </div>
    )
  }

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={t('widgets.clockFullscreen.title')}
      aria-describedby="clock-fullscreen-description"
      data-clock-fullscreen="true"
      className="fixed inset-0 z-[80] h-svh w-screen overflow-hidden outline-none"
    >
      <p id="clock-fullscreen-description" className="sr-only">
        {t('widgets.clockFullscreen.description')}
      </p>
      <ClockDisplayStage data={data} isFullscreen />
    </div>
  )
}
