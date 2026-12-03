import { useApp } from '@/store/app-store'
import {
  fetchSixtyJson,
  normalizeFeed,
  sixtyEndpoint,
  type FeedResult,
  type SixtyFeed,
} from '@/lib/api/sixty'
import { useWidgetResource } from './use-widget-resource'

const EMPTY_FEED: FeedResult = { rows: [] }

export function useSixtyFeed(feed: SixtyFeed) {
  const { settings } = useApp()
  const api = settings.quote?.api
  const { data, error, loading, refreshing, refresh } = useWidgetResource<FeedResult>({
    key: `sixty:${api ?? 'default'}:${feed.path}`,
    fetcher: () =>
      fetchSixtyJson<unknown>(sixtyEndpoint(api, feed.path)).then((raw) =>
        normalizeFeed(feed.id, raw),
      ),
    // 热榜变化快，30 分钟内复用缓存即可，避免每次挂载都抓取远端。
    ttlMs: 30 * 60 * 1000,
  })

  return {
    loading,
    refreshing,
    error: Boolean(error),
    data: data ?? EMPTY_FEED,
    retry: refresh,
  }
}
