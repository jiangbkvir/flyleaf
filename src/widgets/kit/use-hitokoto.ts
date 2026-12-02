import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_QUOTE_API, quoteEndpoint } from '@/lib/api/quote'
import { fetchSixtyText } from '@/lib/api/sixty'
import { useApp } from '@/store/app-store'

export function useHitokoto() {
  const { settings } = useApp()
  const api = settings.quote?.api
  const [text, setText] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const load = useCallback(() => {
    let cancelled = false
    setLoading(true)
    setError(false)
    fetchSixtyText(quoteEndpoint(api ?? DEFAULT_QUOTE_API, 'text'))
      .then((value) => {
        if (cancelled) return
        setText(value)
      })
      .catch(() => {
        if (cancelled) return
        setError(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [api])

  useEffect(() => load(), [load])

  return { text, loading, error, retry: load }
}
