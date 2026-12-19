import { useMemo, useState } from 'react'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SegmentedControl } from '@/components/SegmentedControl'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import {
  addCountdownItem,
  countdownInfo,
  normalizeCountdownItems,
  removeCountdownItem,
  resolveCountdownDate,
  todayISO,
  updateCountdownItem,
  type CountdownCalendar,
  type CountdownItem,
} from '@/lib/model/widgets/countdown'
import {
  LUNAR_DAY_NAMES,
  LUNAR_MONTH_NAMES,
} from '@/lib/model/widgets/lunar'
import { useWidgetI18n, type MessageTranslator } from '@/lib/i18n'
import { useCardViewport } from '@/widgets/kit/viewport'
import { HolidayCalendarBody } from '@/widgets/kit/holiday-card'
import { useWidgetCard } from '@/widgets/kit/card-context'
import zhCNMessages from './i18n/zh-CN'

const EMPTY_COUNTDOWN_ITEMS: CountdownItem[] = []

interface CountdownDraft {
  title: string
  calendar: CountdownCalendar
  date: string
  lunarMonth: number
  lunarDay: number
}

function CountdownForm({
  initial,
  compact,
  onSubmit,
  onCancel,
}: {
  initial: CountdownDraft
  compact: boolean
  onSubmit: (draft: CountdownDraft) => void
  onCancel: () => void
}) {
  const { t } = useWidgetI18n<typeof zhCNMessages>('countdown')
  const [title, setTitle] = useState(initial.title)
  const [calendar, setCalendar] = useState<CountdownCalendar>(initial.calendar)
  const [date, setDate] = useState(initial.date)
  const [lunarMonth, setLunarMonth] = useState(initial.lunarMonth)
  const [lunarDay, setLunarDay] = useState(initial.lunarDay)

  const lunarPreview = useMemo(() => {
    if (calendar !== 'lunar') return ''
    return resolveCountdownDate({
      id: 'draft',
      title: '',
      date: initial.date,
      calendar: 'lunar',
      lunarMonth,
      lunarDay,
    })
  }, [calendar, initial.date, lunarDay, lunarMonth])

  const canSubmit = calendar === 'solar' ? Boolean(date) : true

  function submit() {
    if (!canSubmit) return
    onSubmit({ title, calendar, date, lunarMonth, lunarDay })
  }

  const calendarToggle = compact ? (
    <div className="glass-tile inline-flex shrink-0 items-center gap-0.5 rounded-full p-0.5">
      {(['solar', 'lunar'] as const).map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => setCalendar(value)}
          className={cn(
            'rounded-full px-1 py-0.5 text-[10px] font-medium transition-colors',
            calendar === value
              ? 'bg-accent text-accent-fg shadow-sm'
              : 'text-fg-muted hover:text-fg',
          )}
        >
          {value === 'solar' ? t('calendar.solar') : t('calendar.lunar')}
        </button>
      ))}
    </div>
  ) : (
    <SegmentedControl
      value={calendar}
      options={[
        { value: 'solar', label: t('calendar.solar') },
        { value: 'lunar', label: t('calendar.lunar') },
      ]}
      onChange={setCalendar}
      size="compact"
    />
  )

  const selectTriggerClass = compact
    ? 'h-7 min-w-0 flex-1 gap-1 whitespace-nowrap px-1.5 text-xs [&>svg]:size-3'
    : 'h-8 min-w-0 flex-1 whitespace-nowrap text-xs'

  const lunarSelects = (
    <div className="flex min-w-0 flex-1 items-center gap-1.5">
      <Select
        value={String(lunarMonth)}
        onValueChange={(value) => setLunarMonth(Number(value))}
      >
        <SelectTrigger className={selectTriggerClass}>
          <SelectValue placeholder={t('fields.month')} />
        </SelectTrigger>
        <SelectContent>
          {LUNAR_MONTH_NAMES.map((name, index) => (
            <SelectItem key={name} value={String(index + 1)}>
              {t('lunar.month', { count: index + 1 })}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={String(lunarDay)} onValueChange={(value) => setLunarDay(Number(value))}>
        <SelectTrigger className={selectTriggerClass}>
          <SelectValue placeholder={t('fields.day')} />
        </SelectTrigger>
        <SelectContent>
          {LUNAR_DAY_NAMES.map((name, index) => (
            <SelectItem key={name} value={String(index + 1)}>
              {t('lunar.day', { count: index + 1 })}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )

  if (compact) {
    return (
      <div className="mt-1.5 shrink-0 space-y-1 rounded-xl bg-tile/50 p-1.5">
        <div className="flex items-center justify-between gap-1">
          {calendarToggle}
          <div className="flex shrink-0 items-center">
            <Button
              size="icon-sm"
              className="size-6"
              onClick={submit}
              disabled={!canSubmit}
              aria-label={t('actions.save')}
            >
              <Check className="size-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="size-6"
              onClick={onCancel}
              aria-label={t('actions.cancel')}
            >
              <X className="size-3" />
            </Button>
          </div>
        </div>
        {calendar === 'solar' ? (
          <Input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="h-7 w-full text-xs"
          />
        ) : (
          <div title={lunarPreview ? `${t('lunar.repeat')} · ${t('lunar.next', { date: lunarPreview })}` : undefined}>
            {lunarSelects}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="mt-2 shrink-0 space-y-2 rounded-xl bg-tile/50 p-2.5">
      <Input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder={t('fields.title')}
        className="h-8 text-xs"
      />
      {calendarToggle}
      {calendar === 'solar' ? (
        <div className="flex items-center gap-1.5">
          <Input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="h-8 flex-1 text-xs"
          />
          <Button size="sm" onClick={submit} disabled={!canSubmit}>
            {t('actions.save')}
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={onCancel} aria-label={t('actions.cancel')}>
            <X className="size-3.5" />
          </Button>
        </div>
      ) : (
        <div className="space-y-1.5">
          {lunarSelects}
          <div className="flex items-center gap-1.5">
            <p className="min-w-0 flex-1 truncate text-[10px] text-fg-subtle">
              {t('lunar.repeat')}{lunarPreview ? ` · ${t('lunar.next', { date: lunarPreview })}` : ''}
            </p>
            <Button size="sm" onClick={submit}>
              {t('actions.save')}
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={onCancel} aria-label={t('actions.cancel')}>
              <X className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function CountdownBody() {
  const { t, locale } = useWidgetI18n<typeof zhCNMessages>('countdown')
  const holidayTranslate = useMemo<MessageTranslator>(
    () => (key, params) =>
      t(key as Parameters<typeof t>[0], params),
    [t],
  )
  const { height } = useCardViewport()
  const today = useMemo(() => todayISO(), [])
  const { data: config, update } = useWidgetCard({ items: EMPTY_COUNTDOWN_ITEMS })
  const items = useMemo(() => normalizeCountdownItems(config.items), [config.items])
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [tab, setTab] = useState<'mine' | 'holiday'>('mine')

  function persist(next: CountdownItem[]) {
    update({ items: next })
  }

  function remove(id: string) {
    persist(removeCountdownItem(items, id))
    if (editingId === id) setEditingId(null)
  }

  const sorted = useMemo(
    () =>
      [...items].sort((a, b) =>
        resolveCountdownDate(a).localeCompare(resolveCountdownDate(b)),
      ),
    [items],
  )
  const compact = height > 0 && height < 260

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="glass-tile mb-1.5 inline-flex w-full shrink-0 items-center gap-0.5 rounded-full p-0.5">
        {(
          [
            ['mine', t('tabs.mine')],
            ['holiday', t('tabs.holiday')],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={cn(
              'flex-1 rounded-full px-2 py-0.5 text-[10px] font-medium leading-4 transition-[background-color,color,box-shadow] duration-200',
              tab === value
                ? 'bg-accent text-accent-fg shadow-sm'
                : 'text-fg-muted hover:text-fg',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'holiday' ? (
        <HolidayCalendarBody translate={holidayTranslate} locale={locale} />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            className={cn(
              'flex shrink-0 items-center justify-between',
              compact && (adding || editingId) && 'hidden',
            )}
          >
            <span className="text-[11px] text-fg-subtle">{t('status.count', { count: items.length })}</span>
            <Button variant="ghost" size="sm" onClick={() => setAdding(true)} disabled={adding} aria-label={t('actions.add')}>
              <Plus className="size-3.5" />
              {t('actions.add')}
            </Button>
          </div>

          {adding ? (
            <CountdownForm
              key="add"
              initial={{ title: '', calendar: 'solar', date: today, lunarMonth: 1, lunarDay: 1 }}
              compact={compact}
              onSubmit={(draft) => {
                const next = addCountdownItem(items, draft)
                if (next !== items) {
                  persist(next)
                  setAdding(false)
                }
              }}
              onCancel={() => setAdding(false)}
            />
          ) : null}

          {items.length === 0 && !adding ? (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="mt-2 flex min-h-[72px] w-full flex-1 items-center justify-center rounded-xl border border-dashed border-[var(--line)] px-4 text-center text-xs text-fg-subtle transition hover:border-accent/50 hover:text-fg"
            >
              {t('empty')}
            </button>
          ) : null}

          {sorted.length > 0 ? (
            <ul
              className={cn(
                'no-scrollbar min-h-0 flex-1 overflow-y-auto',
                compact ? 'mt-1.5' : 'mt-2',
                compact ? 'space-y-0.5' : 'space-y-1',
              )}
            >
              {sorted.map((item) => {
                const info = countdownInfo(item, new Date(), t)
                const isLunar = item.calendar === 'lunar'
                const displayDate = resolveCountdownDate(item)
                const lunarLabel = isLunar
                  ? t('lunar.date', {
                      month: item.lunarMonth ?? 1,
                      day: item.lunarDay ?? 1,
                    })
                  : ''
                if (editingId === item.id) {
                  return (
                    <li key={item.id}>
                      <CountdownForm
                        initial={{
                          title: item.title,
                          calendar: item.calendar ?? 'solar',
                          date: displayDate,
                          lunarMonth: item.lunarMonth ?? 1,
                          lunarDay: item.lunarDay ?? 1,
                        }}
                        compact={compact}
                        onSubmit={(draft) => {
                          persist(updateCountdownItem(items, item.id, draft))
                          setEditingId(null)
                        }}
                        onCancel={() => setEditingId(null)}
                      />
                    </li>
                  )
                }
                return (
                  <li
                    key={item.id}
                    className={cn(
                      'group relative flex items-center gap-2 rounded-xl px-2 transition-colors hover:bg-tile/60',
                      compact ? 'py-1' : 'py-1.5',
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] text-fg">
                        {item.title || (isLunar ? lunarLabel : item.date)}
                      </p>
                      <p className="truncate text-[10px] text-fg-subtle">
                        {isLunar
                          ? compact
                            ? `${item.title ? lunarLabel : t('calendar.lunar')} · ${displayDate.slice(5)}`
                            : `${t('calendar.lunar')} ${lunarLabel} · ${displayDate}`
                          : item.date}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={cn(
                          'font-light leading-none tabular-nums',
                          compact ? 'text-lg' : 'text-xl',
                          info.kind === 'future' ? 'text-accent' : 'text-fg',
                        )}
                      >
                        {info.days}
                      </p>
                      <p className="mt-0.5 text-[10px] text-fg-subtle">
                        {info.kind === 'future'
                          ? t('countdown.daysAfter')
                          : info.kind === 'past'
                            ? t('countdown.daysBefore')
                            : t('countdown.today')}
                      </p>
                    </div>
                    <div
                      className={cn(
                        compact
                          ? 'absolute right-1 top-1/2 hidden -translate-y-1/2 items-center rounded-full bg-[var(--panel)]/90 shadow-sm backdrop-blur group-hover:flex'
                          : 'flex shrink-0 opacity-0 transition group-hover:opacity-100',
                      )}
                    >
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setEditingId(item.id)}
                        aria-label={t('actions.edit')}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => remove(item.id)}
                        aria-label={t('actions.delete')}
                      >
                        <Trash2 className="size-3.5 text-red-500" />
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </div>
      )}
    </div>
  )
}
