import { useCallback, useEffect, useState } from 'react'
import { useApp } from '@/store/app-store'
import {
  fetchSixtyJson,
  normalizeFeed,
  sixtyEndpoint,
  type FeedResult,
  type SixtyFeed,
} from '@/lib/sixty'

export interface SixtyFeedState {
  loading: boolean
  error: boolean
  data: FeedResult
}

export function useSixtyFeed(feed: SixtyFeed) {
  const { settings } = useApp()
  const api = settings.quote?.api
  const [state, setState] = useState<SixtyFeedState>({
    loading: true,
    error: false,
    data: { rows: [] },
  })

  const load = useCallback(() => {
    let cancelled = false
    setState((current) => ({ ...current, loading: true, error: false }))
    fetchSixtyJson<unknown>(sixtyEndpoint(api, feed.path))
      .then((data) => {
        if (cancelled) return
        setState({ loading: false, error: false, data: normalizeFeed(feed.id, data) })
      })
      .catch(() => {
        if (cancelled) return
        setState({ loading: false, error: true, data: { rows: [] } })
      })
    return () => {
      cancelled = true
    }
  }, [api, feed.id, feed.path])

  useEffect(() => {
    return load()
  }, [load])

  return { ...state, retry: load }
}
