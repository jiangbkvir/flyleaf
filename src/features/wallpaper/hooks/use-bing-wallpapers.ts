import { useCallback, useEffect, useState } from 'react'
import { loadBingWallpapers } from '@/lib/api/bing'
import { useI18n } from '@/lib/i18n'
import type { BingWallpaper } from '@/types'

export function useBingWallpapers(active: boolean) {
  const { locale } = useI18n()
  const [items, setItems] = useState<BingWallpaper[]>([])
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [source, setSource] = useState<'remote' | 'cache' | 'snapshot' | 'none'>('none')
  const [version, setVersion] = useState(0)

  const refresh = useCallback(() => setVersion((value) => value + 1), [])

  useEffect(() => {
    if (!active) return
    let cancelled = false
    setStatus('loading')
    loadBingWallpapers({ forceRefresh: version > 0, locale })
      .then((result) => {
        if (cancelled) return
        setItems(result.items)
        setSource(result.source)
        setStatus(result.items.length > 0 ? 'ready' : 'error')
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [active, locale, version])

  return { items, status, source, refresh }
}
