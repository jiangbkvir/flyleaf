import { useState } from 'react'
import { Check, Copy, Drumstick } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { fetchSixtyJson } from '@/lib/api/sixty'
import { kfcEndpoint, normalizeKfc, type KfcCopy } from '@/lib/api/kfc'
import { useApp } from '@/store/app-store'
import { cn } from '@/lib/utils'
import { useCardViewport } from '@/widgets/kit/viewport'
import { WidgetRefreshButton } from '@/widgets/kit/refresh-button'
import { useWidgetResource } from '@/widgets/kit/use-widget-resource'
import { useWidgetI18n } from '@/lib/i18n'
import zhCNMessages from './i18n/zh-CN'

const EMPTY_KFC: KfcCopy = { index: 0, text: '' }

export default function KfcCopyBody() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('kfc')
  const { settings } = useApp()
  const api = settings.quote?.api
  const { height } = useCardViewport()
  const { data, error, loading, refreshing, refresh } = useWidgetResource<KfcCopy>({
    key: `sixty:kfc:${api ?? 'default'}`,
    fetcher: () =>
      fetchSixtyJson<unknown>(kfcEndpoint(api)).then((raw) => normalizeKfc(raw)),
    ttlMs: 0,
  })
  const [copied, setCopied] = useState(false)
  const copy = data ?? EMPTY_KFC
  const compact = height > 0 && height < 190

  function copyText() {
    if (!copy.text) return
    const clipboard = navigator.clipboard
    if (!clipboard) {
      toast.error(t('states.unsupportedClipboard'))
      return
    }
    void clipboard
      .writeText(copy.text)
      .then(() => {
        setCopied(true)
        toast.success(t('states.copied'))
        window.setTimeout(() => setCopied(false), 1200)
      })
      .catch(() => toast.error(t('states.copyFailed')))
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-1.5">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <span className="min-w-0 truncate text-[10px] tracking-wide text-fg-subtle">
          {copy.index > 0 ? t('item', { index: copy.index }) : t('title')}
        </span>
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={copyText}
            disabled={!copy.text}
            aria-label={t('actions.copy')}
          >
            {copied ? (
              <Check className="size-3.5 text-accent" />
            ) : (
              <Copy className="size-3.5" />
            )}
          </Button>
          <WidgetRefreshButton
            onRefresh={refresh}
            loading={loading || refreshing}
            label={t('actions.refresh')}
          />
        </div>
      </div>

      {loading && !data ? (
        <div className="min-h-0 flex-1 space-y-2 rounded-xl bg-tile/40 px-3 py-2.5">
          <div className="h-3 animate-pulse rounded bg-tile" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-tile" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-tile" />
        </div>
      ) : error && !data ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 text-center">
          <Drumstick className="size-5 text-fg-subtle" strokeWidth={1.5} />
          <p className="text-[11px] text-fg-subtle">{t('states.loadFailed')}</p>
        </div>
      ) : (
        <div
          className={cn(
            'no-scrollbar min-h-0 flex-1 overflow-y-auto rounded-xl bg-tile/40 px-3',
            compact ? 'py-2' : 'py-2.5',
          )}
        >
          <p
            className={cn(
              'whitespace-pre-wrap text-pretty text-fg',
              compact ? 'text-[12px] leading-relaxed' : 'text-[12.5px] leading-[1.8]',
            )}
          >
            {copy.text || t('states.empty')}
          </p>
        </div>
      )}
    </div>
  )
}

