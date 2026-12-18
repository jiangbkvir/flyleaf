import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react'

export const SYNC_QUIET_WINDOW_MS = 1400

export function useSyncQuietWindow(applyingRef: MutableRefObject<boolean>) {
  const [settledRevision, setSettledRevision] = useState(0)
  const timerRef = useRef<number | null>(null)
  const waitersRef = useRef<Array<() => void>>([])

  const resolveWaiters = useCallback(() => {
    const waiters = waitersRef.current
    waitersRef.current = []
    waiters.forEach((resolve) => resolve())
  }, [])

  const settle = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    applyingRef.current = false
    resolveWaiters()
    setSettledRevision((revision) => revision + 1)
  }, [applyingRef, resolveWaiters])

  const begin = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    applyingRef.current = true
    timerRef.current = window.setTimeout(settle, SYNC_QUIET_WINDOW_MS)
  }, [applyingRef, settle])

  const waitForSettled = useCallback(() => {
    if (!applyingRef.current) return Promise.resolve()
    return new Promise<void>((resolve) => {
      waitersRef.current.push(resolve)
    })
  }, [applyingRef])

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    applyingRef.current = false
    resolveWaiters()
  }, [applyingRef, resolveWaiters])

  return { begin, settledRevision, waitForSettled }
}
