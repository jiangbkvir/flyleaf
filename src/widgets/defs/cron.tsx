import { useMemo, useState } from 'react'
import { CalendarClock, Check, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { describeCron, nextCronRuns, parseCron } from '@/lib/model/widgets/cron'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useWidgetCard } from '@/widgets/kit/card-context'
import { defineWidget } from '@/widgets/define-widget'

const FIELD_META = [
  { label: '分', title: '分钟', placeholder: '0-59' },
  { label: '时', title: '小时', placeholder: '0-23' },
  { label: '日', title: '日期', placeholder: '1-31' },
  { label: '月', title: '月份', placeholder: '1-12' },
  { label: '周', title: '星期', placeholder: '0-7' },
]

const PRESETS: { label: string; parts: string[] }[] = [
  { label: '每分钟', parts: ['*', '*', '*', '*', '*'] },
  { label: '每 5 分钟', parts: ['*/5', '*', '*', '*', '*'] },
  { label: '每小时整点', parts: ['0', '*', '*', '*', '*'] },
  { label: '每天 0 点', parts: ['0', '0', '*', '*', '*'] },
  { label: '每天 9 点', parts: ['0', '9', '*', '*', '*'] },
  { label: '工作日 9 点', parts: ['0', '9', '*', '*', '1-5'] },
  { label: '每周一 9 点', parts: ['0', '9', '*', '*', '1'] },
  { label: '每月 1 日', parts: ['0', '0', '1', '*', '*'] },
]

const CRON_DEFAULTS: { parts: string[] } = { parts: PRESETS[1].parts }

function normalizeParts(value: unknown): string[] {
  if (!Array.isArray(value) || value.length !== 5) return [...CRON_DEFAULTS.parts]
  return value.map((part, index) =>
    typeof part === 'string' ? part : CRON_DEFAULTS.parts[index],
  )
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function formatRun(date: Date) {
  const now = new Date()
  const startOfDay = (value: Date) =>
    new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  const dayDiff = Math.round((startOfDay(date) - startOfDay(now)) / 86_400_000)
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`
  if (dayDiff === 0) return `今天 ${time}`
  if (dayDiff === 1) return `明天 ${time}`
  if (dayDiff === 2) return `后天 ${time}`
  if (dayDiff > 2 && dayDiff < 7) {
    return `周${'日一二三四五六'[date.getDay()]} ${time}`
  }
  const dateText = `${date.getMonth() + 1} 月 ${date.getDate()} 日 ${time}`
  return date.getFullYear() === now.getFullYear()
    ? dateText
    : `${date.getFullYear()} 年 ${dateText}`
}

export function CronBody() {
  const { height } = useCardViewport()
  const { data, update } = useWidgetCard(CRON_DEFAULTS)
  const parts = useMemo(() => normalizeParts(data.parts), [data.parts])

  const expression = parts.join(' ').replace(/\s+/g, ' ').trim()
  const parsed = useMemo(() => parseCron(expression), [expression])
  const description = useMemo(() => describeCron(expression), [expression])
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
      toast.success('已复制 Cron 表达式')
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
          aria-label="复制 Cron 表达式"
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
                <span className="text-fg-subtle">{index === 0 ? '下次' : `第 ${index + 1} 次`}</span>
                <span className="truncate font-mono tabular-nums text-fg">{formatRun(run)}</span>
              </div>
            ))
          ) : (
            <p className="text-[11px] text-fg-subtle">未来 4 年内没有匹配时间</p>
          )}
        </div>
      ) : null}

      <div className="grid shrink-0 grid-cols-5 gap-1">
        {FIELD_META.map((field, index) => (
          <label key={field.title} className="flex min-w-0 flex-col gap-0.5">
            <span
              className={cn(
                'text-center tracking-wide text-fg-subtle',
                tiny ? 'text-[8px]' : 'text-[9px]',
              )}
            >
              {field.label}
            </span>
            <Input
              value={parts[index]}
              onChange={(event) => updateField(index, event.target.value)}
              aria-label={field.title}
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
            const active = activePreset?.label === preset.label
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => update({ parts: [...preset.parts] })}
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[10px] transition-colors',
                  active
                    ? 'border-accent/50 bg-accent/15 text-accent'
                    : 'border-panel-border bg-tile/40 text-fg-subtle hover:bg-tile hover:text-fg',
                )}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

export default defineWidget({
  id: 'cron',
  title: 'Cron 表达式',
  description: '解析 Cron 表达式并预览接下来几次执行时间',
  icon: CalendarClock,
  category: '工具',
  order: 200,
  autoAdd: true,
  size: { w: 6, h: 4 },
  maxRows: 5,
  Body: CronBody,
})
