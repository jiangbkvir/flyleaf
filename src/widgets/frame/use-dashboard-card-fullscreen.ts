import { useCallback, useEffect, useState } from 'react'

interface DashboardCardFullscreenOptions {
  immersive: boolean
  onEnter?: () => void
}

export function useDashboardCardFullscreen({
  immersive,
  onEnter,
}: DashboardCardFullscreenOptions) {
  const [fullscreen, setFullscreen] = useState(false)

  const enterFullscreen = useCallback(() => {
    onEnter?.()
    setFullscreen(true)
    if (!immersive || typeof document === 'undefined') return
    if (document.fullscreenElement) return
    const root = document.documentElement
    if (!root.requestFullscreen) return
    void root.requestFullscreen({ navigationUI: 'hide' }).catch(() => {
      // 浏览器拒绝原生全屏时保留页面内全屏作为降级方案。
    })
  }, [immersive, onEnter])

  const leaveFullscreen = useCallback(() => setFullscreen(false), [])

  const exitFullscreen = useCallback(() => {
    setFullscreen(false)
    if (typeof document === 'undefined' || !document.fullscreenElement) return
    void document.exitFullscreen().catch(() => {
      // 浏览器可能已通过 Esc 退出，此时无需额外处理。
    })
  }, [])

  useEffect(() => {
    if (!fullscreen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') exitFullscreen()
    }
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) setFullscreen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      document.body.style.overflow = previousOverflow
    }
  }, [exitFullscreen, fullscreen])

  return {
    fullscreen,
    enterFullscreen,
    leaveFullscreen,
    exitFullscreen,
  }
}
