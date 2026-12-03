import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_QUOTE_API, quoteEndpoint } from '@/lib/api/quote'
import { fetchSixtyText } from '@/lib/api/sixty'
import { useApp } from '@/store/app-store'

export function useHitokoto() {
  const { settings } = useApp()
  const api = settings.quote?.api
  const [state, setState] = useState<{
    text: string | null
    loading: boolean
    refreshing: boolean
    error: boolean
  }>({ text: null, loading: true, refreshing: false, error: false })

  const load = useCallback(() => {
    let cancelled = false
    setState((current) => ({
      ...current,
      loading: current.text === null,
      refreshing: current.text !== null,
      error: false,
    }))
    fetchSixtyText(quoteEndpoint(api ?? DEFAULT_QUOTE_API, 'text'))
      .then((value) => {
        if (cancelled) return
        setState({ text: value, loading: false, refreshing: false, error: false })
      })
      .catch(() => {
        if (cancelled) return
        setState((current) => ({
          ...current,
          loading: false,
          refreshing: false,
          error: true,
        }))
      })
    return () => {
      cancelled = true
    }
  }, [api])

  useEffect(() => load(), [load])

  return { ...state, retry: load }
}
