import { useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Check,
  Copy,
  Globe2,
  Loader2,
  Search,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  fetchCurrentIpDetails,
  fetchIpDetails,
  ipLookupLanguage,
  isValidIp,
  normalizeIpInput,
  type CurrentIpDetails,
} from '@/lib/api/ip'
import { useWidgetI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { useApp } from '@/store/app-store'
import { useCardViewport } from '@/widgets/kit/viewport'
import { WidgetRefreshButton } from '@/widgets/kit/refresh-button'
import { useWidgetResource } from '@/widgets/kit/use-widget-resource'
import zhCNMessages from './i18n/zh-CN'

type LookupMode = 'current' | 'manual'

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-[9px] uppercase tracking-[0.08em] text-fg-subtle">
        {label}
      </p>
      <p className="truncate text-[11px] font-medium text-fg" title={value}>
        {value}
      </p>
    </div>
  )
}

export default function IpLookupBody() {
  const { t, locale } = useWidgetI18n<typeof zhCNMessages>('ip-lookup')
  const { settings } = useApp()
  const { width, height } = useCardViewport()
  const api = settings.quote?.api
  const [mode, setMode] = useState<LookupMode>('current')
  const [draft, setDraft] = useState('')
  const [queryIp, setQueryIp] = useState('')
  const [inputError, setInputError] = useState('')
  const [copied, setCopied] = useState(false)

  const language = ipLookupLanguage(locale)
  const enabled = mode === 'current' || Boolean(queryIp)
  const resource = useWidgetResource<CurrentIpDetails>({
    key:
      mode === 'current'
        ? `ip-lookup:current:${api ?? 'default'}:${language}`
        : `ip-lookup:manual:${queryIp}:${language}`,
    fetcher: () =>
      mode === 'current'
        ? fetchCurrentIpDetails(api, locale, t)
        : fetchIpDetails(queryIp, locale, t).then((details) => ({
            ip: queryIp,
            details,
          })),
    ttlMs: mode === 'current' ? 5 * 60 * 1000 : 30 * 60 * 1000,
    enabled,
  })

  const compact = height > 0 && height < 260
  const narrow = width > 0 && width < 230
  const data = resource.data
  const details = data?.details
  const ip = data?.ip ?? (mode === 'manual' ? queryIp : '')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = normalizeIpInput(draft)
    if (!isValidIp(next)) {
      setInputError(t('states.invalid'))
      return
    }
    setInputError('')
    setQueryIp(next)
    setMode('manual')
    setCopied(false)
  }

  function showCurrent() {
    setMode('current')
    setQueryIp('')
    setDraft('')
    setInputError('')
    setCopied(false)
  }

  function copyIp() {
    if (!ip) return
    void navigator.clipboard
      ?.writeText(ip)
      .then(() => {
        setCopied(true)
        toast.success(t('states.copied'))
        window.setTimeout(() => setCopied(false), 1200)
      })
      .catch(() => toast.error(t('states.copyFailed')))
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Globe2 className="size-3.5 shrink-0 text-accent" />
          <span className="truncate text-[10px] font-medium tracking-wide text-fg-muted">
            {mode === 'current' ? t('labels.current') : t('labels.manual')}
            {narrow ? '' : ip ? ` · ${ip}` : ''}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {mode === 'manual' ? (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[10px]"
              onClick={showCurrent}
            >
              {t('actions.current')}
            </Button>
          ) : null}
          <WidgetRefreshButton
            onRefresh={resource.refresh}
            loading={resource.loading || resource.refreshing}
            label={t('actions.refresh')}
          />
        </div>
      </div>

      <form onSubmit={submit} className="flex shrink-0 items-center gap-1.5">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-fg-subtle" />
          <Input
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value)
              setInputError('')
            }}
            placeholder={t('fields.placeholder')}
            aria-label={t('fields.ip')}
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            className={cn(
              'h-8 min-w-0 pl-8 pr-2.5 text-[12px] tabular-nums',
              inputError && 'border-red-400/60 focus:border-red-400/60 focus:ring-red-400/15',
            )}
          />
        </div>
        <Button type="submit" size="sm" className="h-8 shrink-0 px-3">
          {t('actions.query')}
        </Button>
      </form>

      {inputError ? (
        <p className="shrink-0 text-[10px] leading-relaxed text-red-400" role="alert">
          {inputError}
        </p>
      ) : null}

      {resource.loading && !data ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 rounded-xl bg-tile/40 text-fg-subtle">
          <Loader2 className="size-5 animate-spin" />
          <p className="text-[11px]">{t('states.loading')}</p>
        </div>
      ) : resource.error && !data ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 rounded-xl bg-tile/40 px-4 text-center text-fg-subtle">
          <AlertCircle className="size-5 text-red-400" />
          <p className="text-[11px] leading-relaxed">{t('states.loadFailed')}</p>
          <Button variant="ghost" size="sm" className="h-7 px-2" onClick={resource.refresh}>
            {t('actions.retry')}
          </Button>
        </div>
      ) : data ? (
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto rounded-xl bg-tile/40 px-3 py-2.5">
          <div className="flex min-w-0 items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="break-all text-[15px] font-semibold leading-snug tracking-[-0.02em] text-fg">
                {data.ip}
              </p>
              <p className="mt-0.5 truncate text-[10px] text-fg-subtle">
                {details?.type || t('labels.unknown')}
                {details?.continent ? ` · ${details.continent}` : ''}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={copyIp}
              aria-label={t('actions.copy')}
            >
              {copied ? (
                <Check className="size-3.5 text-accent" />
              ) : (
                <Copy className="size-3.5" />
              )}
            </Button>
          </div>

          {details ? (
            <div
              className={cn(
                'mt-2 grid gap-x-3 gap-y-2',
                compact ? 'grid-cols-2' : 'grid-cols-3',
              )}
            >
              <InfoCell
                label={t('labels.country')}
                value={details.country || t('labels.unknown')}
              />
              <InfoCell
                label={t('labels.region')}
                value={details.region || t('labels.unknown')}
              />
              <InfoCell
                label={t('labels.city')}
                value={details.city || t('labels.unknown')}
              />
              <InfoCell
                label={t('labels.isp')}
                value={details.isp || details.org || t('labels.unknown')}
              />
              <InfoCell
                label={t('labels.timezone')}
                value={details.timezone || t('labels.unknown')}
              />
              <InfoCell
                label={t('labels.asn')}
                value={details.asn === null ? t('labels.unknown') : `AS${details.asn}`}
              />
            </div>
          ) : (
            <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-400/10 px-2 py-1.5 text-[10px] leading-relaxed text-amber-600 dark:text-amber-300">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
              <span>{t('states.detailFailed')}</span>
            </div>
          )}

          <p className="mt-2 text-[9px] leading-relaxed text-fg-subtle">
            {mode === 'current' ? t('states.currentTip') : t('states.manualTip')}
          </p>
        </div>
      ) : null}
    </div>
  )
}
