import { useCallback, useEffect, useRef, useState } from 'react'

function exitNativeFullscreen() {
  if (
    typeof document === 'undefined' ||
    document.fullscreenElement !== document.documentElement
  ) {
    return
  }
  void document.exitFullscreen().catch(() => {
    // 浏览器可能已通过 Esc 退出，此时无需额外处理。
  })
}

export function useClockFullscreen() {
  const [isOpen, setIsOpen] = useState(false)
  const openRef = useRef(false)
  const requestIdRef = useRef(0)
  const nativeActiveRef = useRef(false)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  const close = useCallback(() => {
    openRef.current = false
    nativeActiveRef.current = false
    requestIdRef.current += 1
    setIsOpen(false)
    exitNativeFullscreen()
  }, [])

  const open = useCallback(() => {
    if (openRef.current) return
    openRef.current = true
    nativeActiveRef.current = false
    const requestId = ++requestIdRef.current
    if (typeof document !== 'undefined') {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
    }
    setIsOpen(true)

    if (typeof document === 'undefined') return
    if (document.fullscreenElement === document.documentElement) {
      nativeActiveRef.current = true
      return
    }
    if (document.fullscreenElement) return

    const root = document.documentElement
    if (!root.requestFullscreen) return

    let request: Promise<void>
    try {
      request = root.requestFullscreen({ navigationUI: 'hide' })
    } catch {
      return
    }

    void request
      .then(() => {
        if (requestId === requestIdRef.current && openRef.current) {
          nativeActiveRef.current = true
          return
        }
        if (!openRef.current) exitNativeFullscreen()
      })
      .catch(() => {
        // 浏览器拒绝原生全屏时保留页面内全屏作为降级方案。
      })
  }, [])

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      close()
    }
    const handleFullscreenChange = () => {
      if (document.fullscreenElement === document.documentElement) {
        nativeActiveRef.current = true
        return
      }
      if (!document.fullscreenElement && nativeActiveRef.current) close()
    }

    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [close, isOpen])

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return
    const previousOverflow = document.body.style.overflow
    const appRoot = document.getElementById('root')
    const previousInert = appRoot?.inert ?? false
    if (appRoot) appRoot.inert = true
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
      if (appRoot) appRoot.inert = previousInert
      previousFocusRef.current?.focus({ preventScroll: true })
      previousFocusRef.current = null
    }
  }, [isOpen])

  useEffect(
    () => () => {
      if (!openRef.current) return
      openRef.current = false
      nativeActiveRef.current = false
      requestIdRef.current += 1
      exitNativeFullscreen()
    },
    [],
  )

  return { isOpen, open, close }
}
