import { useMemo, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import {
  describeCron,
  nextCronRuns,
  parseCron,
  type CronTranslator,
} from '@/lib/model/widgets/cron'
import { useWidgetI18n } from '@/lib/i18n'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useWidgetCard } from '@/widgets/kit/card-context'
import zhCNMessages from './i18n/zh-CN'

const FIELD_META = [
  { key: 'minute', placeholder: '0-59' },
  { key: 'hour', placeholder: '0-23' },
  { key: 'day', placeholder: '1-31' },
  { key: 'month', placeholder: '1-12' },
  { key: 'weekday', placeholder: '0-7' },
]

const PRESETS: { id: string; parts: string[] }[] = [
  { id: 'everyMinute', parts: ['*', '*', '*', '*', '*'] },
  { id: 'everyFiveMinutes', parts: ['*/5', '*', '*', '*', '*'] },
  { id: 'hourly', parts: ['0', '*', '*', '*', '*'] },
  { id: 'dailyMidnight', parts: ['0', '0', '*', '*', '*'] },
  { id: 'dailyNine', parts: ['0', '9', '*', '*', '*'] },
  { id: 'weekdayNine', parts: ['0', '9', '*', '*', '1-5'] },
  { id: 'mondayNine', parts: ['0', '9', '*', '*', '1'] },
  { id: 'monthlyFirst', parts: ['0', '0', '1', '*', '*'] },
]

const CRON_DEFAULTS: { parts: string[] } = { parts: PRESETS[1].parts }

function normalizeParts(value: unknown): string[] {
  if (!Array.isArray(value) || value.length !== 5) return [...CRON_DEFAULTS.parts]
  return value.map((part, index) =>
    typeof part === 'string' ? part : CRON_DEFAULTS.parts[index],
  )
}

function formatRun(
  date: Date,
  locale: string,
  translate: (key: string, params?: Record<string, string | number | undefined>) => string,
) {
  const now = new Date()
  const startOfDay = (value: Date) =>
    new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  const dayDiff = Math.round((startOfDay(date) - startOfDay(now)) / 86_400_000)
  const time = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
  if (dayDiff === 0) return translate('runs.today', { time })
  if (dayDiff === 1) return translate('runs.tomorrow', { time })
  if (dayDiff === 2) return translate('runs.dayAfterTomorrow', { time })
  return new Intl.DateTimeFormat(locale, {
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' as const }),
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export default function CronBody() {
  const { t, locale } = useWidgetI18n<typeof zhCNMessages>('cron')
  const translateCron: CronTranslator = (key, params) =>
    t(key as Parameters<typeof t>[0], params)
  const { height } = useCardViewport()
  const { data, update } = useWidgetCard(CRON_DEFAULTS)
  const parts = useMemo(() => normalizeParts(data.parts), [data.parts])

  const expression = parts.join(' ').replace(/\s+/g, ' ').trim()
  const parsed = useMemo(() => parseCron(expression, translateCron), [expression, translateCron])
  const description = useMemo(
    () => describeCron(expression, translateCron),
    [expression, translateCron],
  )
  const runs = useMemo(
    () => (parsed.valid ? nextCronRuns(expression, 3) : []),
    [expression, parsed.valid],
  )
  const [copied, setCopied] = useState(false)

  const tiny = height > 0 && height < 150
  const compact = !tiny && height > 0 && height < 190
  const showNext = height === 0 || height >= 168
  const showThird = height === 0 || height >= 215
  const showPresets = height === 0 || height >= 255
  const nextCount = showThird ? 3 : 2

  function updateField(index: number, value: string) {
    update({ parts: parts.map((part, i) => (i === index ? value : part)) })
  }

  function copy() {
    void navigator.clipboard?.writeText(expression).then(() => {
      setCopied(true)
      toast.success(t('states.copied'))
      window.setTimeout(() => setCopied(false), 1200)
    })
  }

  const activePreset = PRESETS.find((preset) => preset.parts.join(' ') === expression)

  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-col',
        tiny ? 'gap-1' : compact ? 'gap-2' : 'gap-2.5',
      )}
    >
      <div className="flex shrink-0 items-center gap-1.5">
        <div
          className={cn(
            'min-w-0 flex-1 truncate rounded-xl border bg-field px-2.5 font-mono tabular-nums',
            tiny ? 'py-1 text-[11px]' : 'py-1.5 text-[12px]',
            parsed.valid ? 'border-panel-border text-fg' : 'border-red-500/60 text-red-500',
          )}
          title={expression}
        >
          {expression || '—'}
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={copy}
          disabled={!parsed.valid}
          aria-label={t('actions.copy')}
        >
          {copied ? <Check className="size-3.5 text-accent" /> : <Copy className="size-3.5" />}
        </Button>
      </div>

      <p
        className={cn(
          'shrink-0 leading-snug',
          tiny ? 'line-clamp-1' : 'line-clamp-2',
          tiny ? 'text-[10px]' : 'text-[11px]',
          parsed.valid ? 'text-fg-subtle' : 'text-red-500',
        )}
      >
        {parsed.valid ? description : parsed.error}
      </p>

      {showNext && parsed.valid ? (
        <div className="flex min-h-0 flex-1 flex-col gap-1">
          {runs.length > 0 ? (
            runs.slice(0, nextCount).map((run, index) => (
              <div
                key={run.getTime()}
                className="flex shrink-0 items-center justify-between gap-2 rounded-lg bg-tile/40 px-2 py-1 text-[11px]"
              >
                <span className="text-fg-subtle">
                  {index === 0 ? t('runs.next') : t('runs.ordinal', { count: index + 1 })}
                </span>
                <span className="truncate font-mono tabular-nums text-fg">
                  {formatRun(run, locale, (key, params) => t(key as Parameters<typeof t>[0], params))}
                </span>
              </div>
            ))
          ) : (
            <p className="text-[11px] text-fg-subtle">{t('runs.none')}</p>
          )}
        </div>
      ) : null}

      <div className="grid shrink-0 grid-cols-5 gap-1">
        {FIELD_META.map((field, index) => (
          <label key={field.key} className="flex min-w-0 flex-col gap-0.5">
            <span
              className={cn(
                'text-center tracking-wide text-fg-subtle',
                tiny ? 'text-[8px]' : 'text-[9px]',
              )}
            >
              {t(`fields.${field.key}.short` as Parameters<typeof t>[0])}
            </span>
            <Input
              value={parts[index]}
              onChange={(event) => updateField(index, event.target.value)}
              aria-label={t(`fields.${field.key}.label` as Parameters<typeof t>[0])}
              placeholder={field.placeholder}
              spellCheck={false}
              className={cn(
                'px-1 text-center font-mono tabular-nums',
                tiny ? 'h-6 text-[10px]' : 'h-7 text-[11px]',
              )}
            />
          </label>
        ))}
      </div>

      {showPresets ? (
        <div className="flex shrink-0 flex-wrap gap-1">
          {PRESETS.map((preset) => {
            const active = activePreset?.id === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => update({ parts: [...preset.parts] })}
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[10px] transition-colors',
                  active
                    ? 'border-accent/50 bg-accent/15 text-accent'
                    : 'border-panel-border bg-tile/40 text-fg-subtle hover:bg-tile hover:text-fg',
                )}
              >
                {t(`presets.${preset.id}` as Parameters<typeof t>[0])}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

