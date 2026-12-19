import { useApp } from '@/store/app-store'
import {
  fetchSixtyJson,
  normalizeFeed,
  sixtyEndpoint,
  type FeedResult,
  type SixtyFeed,
} from '@/lib/api/sixty'
import { useI18n, type MessageTranslator } from '@/lib/i18n'
import { useWidgetResource } from './use-widget-resource'

const EMPTY_FEED: FeedResult = { rows: [] }

export function useSixtyFeed(feed: SixtyFeed, translate?: MessageTranslator) {
  const { settings } = useApp()
  const { locale } = useI18n()
  const api = settings.quote?.api
  const { data, error, loading, refreshing, refresh } = useWidgetResource<FeedResult>({
    key: `sixty:${locale}:${api ?? 'default'}:${feed.path}`,
    fetcher: () =>
      fetchSixtyJson<unknown>(sixtyEndpoint(api, feed.path)).then((raw) =>
        normalizeFeed(feed.id, raw, translate),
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
