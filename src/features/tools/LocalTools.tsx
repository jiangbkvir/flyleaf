import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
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
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'
import {
  convertArea,
  convertDataSize,
  convertLength,
  convertTemperature,
  convertWeight,
  formatConvertedValue,
  type AreaUnit,
  type DataUnit,
  generatePassword,
  type LengthUnit,
  type TempUnit,
  type WeightUnit,
} from '@/lib/local-tools'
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
} from '@/lib/countdown'
import {
  LUNAR_DAY_NAMES,
  LUNAR_MONTH_NAMES,
  lunarDayLabel,
  lunarMonthLabel,
} from '@/lib/lunar'
import { useCardViewport } from './card-size'
import { HolidayCalendarBody } from './HolidayCard'
import { useToolCardData } from './tool-card-context'

const EMPTY_COUNTDOWN_ITEMS: CountdownItem[] = []

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    void navigator.clipboard?.writeText(value).then(() => {
      setCopied(true)
      toast.success('已复制')
      window.setTimeout(() => setCopied(false), 1200)
    })
  }
  return (
    <Button variant="ghost" size="icon-sm" onClick={copy} aria-label="复制">
      {copied ? <Check className="size-3.5 text-accent" /> : <Copy className="size-3.5" />}
    </Button>
  )
}

export function PasswordBody() {
  const { height } = useCardViewport()
  const { data: config, update } = useToolCardData({
    length: 16,
    lowercase: true,
    uppercase: true,
    numbers: true,
    symbols: true,
  })
  const { length, lowercase, uppercase, numbers, symbols } = config
  const [password, setPassword] = useState('')

  useEffect(() => {
    setPassword(generatePassword({ length, lowercase, uppercase, numbers, symbols }))
  }, [length, lowercase, uppercase, numbers, symbols])

  function refresh() {
    setPassword(generatePassword({ length, lowercase, uppercase, numbers, symbols }))
  }

  const tiny = height > 0 && height < 150
  const compact = height > 0 && height < 190
  const distribute = height >= 200

  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-col',
        tiny ? 'gap-1.5' : compact ? 'gap-2' : 'gap-3',
        distribute && 'justify-between',
      )}
    >
      <div
        className={cn(
          'flex shrink-0 items-center gap-1 rounded-xl border border-panel-border bg-field transition focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/20',
          tiny ? 'px-1.5 py-0.5' : 'px-2 py-1.5',
        )}
      >
        <Input
          readOnly
          value={password}
          aria-label="生成的密码"
          className={cn(
            'min-w-0 flex-1 border-0 bg-transparent px-1 font-mono text-fg shadow-none focus:ring-0',
            tiny ? 'h-7 text-[12px]' : 'h-8 text-[13px]',
          )}
        />
        <CopyButton value={password} />
        <Button variant="ghost" size="icon-sm" onClick={refresh} aria-label="刷新密码">
          <RefreshCw className="size-3.5" />
        </Button>
      </div>
      {tiny ? (
        <div className="flex shrink-0 items-center gap-2 text-[10px] text-fg-muted">
          <span className="shrink-0">长度</span>
          <Slider
            min={4}
            max={64}
            step={1}
            value={[length]}
            onValueChange={([value]) => update({ length: value })}
            aria-label="密码长度"
            className="flex-1"
          />
          <span className="w-5 shrink-0 text-right tabular-nums text-fg">{length}</span>
        </div>
      ) : (
        <div className="shrink-0">
          <div className="mb-1.5 flex items-center justify-between text-[12px] text-fg-muted">
            <span>长度</span>
            <span className="tabular-nums text-fg">{length}</span>
          </div>
          <Slider
            min={4}
            max={64}
            step={1}
            value={[length]}
            onValueChange={([value]) => update({ length: value })}
            aria-label="密码长度"
          />
        </div>
      )}
      <div>
        <div
          className={cn(
            'grid',
            tiny ? 'grid-cols-4 gap-1' : 'grid-cols-2 gap-x-2 gap-y-2',
          )}
        >
          {(
            [
              ['小写', lowercase, (checked: boolean) => update({ lowercase: checked })],
              ['大写', uppercase, (checked: boolean) => update({ uppercase: checked })],
              ['数字', numbers, (checked: boolean) => update({ numbers: checked })],
              ['符号', symbols, (checked: boolean) => update({ symbols: checked })],
            ] as const
          ).map(([label, checked, setChecked]) => (
            <label
              key={label}
              title={tiny ? label : undefined}
              aria-label={tiny ? label : undefined}
              className={cn(
                'flex items-center text-fg-muted',
                tiny
                  ? 'justify-center'
                  : 'justify-between gap-2 text-[12px]',
              )}
            >
              {tiny ? null : label}
              <Switch checked={checked} onCheckedChange={setChecked} />
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}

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
          {value === 'solar' ? '公历' : '农历'}
        </button>
      ))}
    </div>
  ) : (
    <SegmentedControl
      value={calendar}
      options={[
        { value: 'solar', label: '公历' },
        { value: 'lunar', label: '农历' },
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
          <SelectValue placeholder="月份" />
        </SelectTrigger>
        <SelectContent>
          {LUNAR_MONTH_NAMES.map((name, index) => (
            <SelectItem key={name} value={String(index + 1)}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={String(lunarDay)} onValueChange={(value) => setLunarDay(Number(value))}>
        <SelectTrigger className={selectTriggerClass}>
          <SelectValue placeholder="日期" />
        </SelectTrigger>
        <SelectContent>
          {LUNAR_DAY_NAMES.map((name, index) => (
            <SelectItem key={name} value={String(index + 1)}>
              {name}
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
              aria-label="保存"
            >
              <Check className="size-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="size-6"
              onClick={onCancel}
              aria-label="取消"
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
          <div title={lunarPreview ? `农历每年重复 · 下次 ${lunarPreview}` : undefined}>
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
        placeholder="名称（可选）"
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
            保存
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={onCancel} aria-label="取消">
            <X className="size-3.5" />
          </Button>
        </div>
      ) : (
        <div className="space-y-1.5">
          {lunarSelects}
          <div className="flex items-center gap-1.5">
            <p className="min-w-0 flex-1 truncate text-[10px] text-fg-subtle">
              农历每年重复{lunarPreview ? ` · 下次 ${lunarPreview}` : ''}
            </p>
            <Button size="sm" onClick={submit}>
              保存
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={onCancel} aria-label="取消">
              <X className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export function CountdownBody() {
  const { height } = useCardViewport()
  const today = useMemo(() => todayISO(), [])
  const { data: config, update } = useToolCardData({ items: EMPTY_COUNTDOWN_ITEMS })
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
            ['mine', '我的倒数日'],
            ['holiday', '法定节假日'],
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
        <HolidayCalendarBody />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            className={cn(
              'flex shrink-0 items-center justify-between',
              compact && (adding || editingId) && 'hidden',
            )}
          >
            <span className="text-[11px] text-fg-subtle">共 {items.length} 项</span>
            <Button variant="ghost" size="sm" onClick={() => setAdding(true)} disabled={adding}>
              <Plus className="size-3.5" />
              添加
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
              添加第一个倒数日或纪念日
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
                const info = countdownInfo(item)
                const isLunar = item.calendar === 'lunar'
                const displayDate = resolveCountdownDate(item)
                const lunarLabel = isLunar
                  ? `${lunarMonthLabel(item.lunarMonth ?? 1)}${lunarDayLabel(item.lunarDay ?? 1)}`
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
                            ? `${item.title ? lunarLabel : '农历'}·${displayDate.slice(5)}`
                            : `农历 ${lunarLabel} · ${displayDate}`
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
                      <p className="mt-0.5 text-[10px] text-fg-subtle">{info.text}</p>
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
                        aria-label="编辑"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => remove(item.id)}
                        aria-label="删除"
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

type ConvertCategory = 'length' | 'weight' | 'area' | 'data' | 'temp'

const LENGTH_UNITS: LengthUnit[] = ['m', 'km', 'cm', 'mm', 'inch', 'foot', 'mile', 'chi']
const WEIGHT_UNITS: WeightUnit[] = ['kg', 'g', 'jin', 'liang', 'ton', 'lb', 'oz']
const AREA_UNITS: AreaUnit[] = ['sqm', 'mu', 'hectare', 'sqkm', 'sqft']
const DATA_UNITS: DataUnit[] = ['b', 'kb', 'mb', 'gb', 'tb']
const TEMP_UNITS: TempUnit[] = ['c', 'f', 'k']

const LENGTH_LABELS: Record<string, string> = {
  m: '米',
  km: '千米',
  cm: '厘米',
  mm: '毫米',
  inch: '英寸',
  foot: '英尺',
  mile: '英里',
  chi: '市尺',
}

const WEIGHT_LABELS: Record<string, string> = {
  kg: '千克',
  g: '克',
  jin: '斤',
  liang: '两',
  ton: '吨',
  lb: '磅',
  oz: '盎司',
}

const AREA_LABELS: Record<string, string> = {
  sqm: '平方米',
  mu: '亩',
  hectare: '公顷',
  sqkm: '平方千米',
  sqft: '平方英尺',
}

const DATA_LABELS: Record<string, string> = {
  b: 'B',
  kb: 'KB',
  mb: 'MB',
  gb: 'GB',
  tb: 'TB',
}

const TEMP_LABELS: Record<string, string> = {
  c: '摄氏度',
  f: '华氏度',
  k: '开尔文',
}

const CATEGORY_OPTIONS: Array<{ value: ConvertCategory; label: string }> = [
  { value: 'length', label: '长度' },
  { value: 'weight', label: '重量' },
  { value: 'area', label: '面积' },
  { value: 'data', label: '数据' },
  { value: 'temp', label: '温度' },
]

export function ConverterBody() {
  const { height } = useCardViewport()
  const { data: config, update } = useToolCardData({
    category: 'length' as ConvertCategory,
    value: '1',
    from: 'm',
    to: 'km',
  })
  const { category, value, from, to } = config

  function changeCategory(next: ConvertCategory) {
    if (next === 'length') {
      update({ category: next, from: 'm', to: 'km' })
    } else if (next === 'weight') {
      update({ category: next, from: 'kg', to: 'lb' })
    } else if (next === 'area') {
      update({ category: next, from: 'sqm', to: 'mu' })
    } else if (next === 'data') {
      update({ category: next, from: 'mb', to: 'gb' })
    } else {
      update({ category: next, from: 'c', to: 'f' })
    }
  }

  const units: string[] =
    category === 'length'
      ? LENGTH_UNITS
      : category === 'weight'
        ? WEIGHT_UNITS
        : category === 'area'
          ? AREA_UNITS
          : category === 'data'
            ? DATA_UNITS
            : TEMP_UNITS
  const labels: Record<string, string> =
    category === 'length'
      ? LENGTH_LABELS
      : category === 'weight'
        ? WEIGHT_LABELS
        : category === 'area'
          ? AREA_LABELS
          : category === 'data'
            ? DATA_LABELS
            : TEMP_LABELS
  const numeric = Number.parseFloat(value)

  const result = useMemo(() => {
    if (!Number.isFinite(numeric)) return Number.NaN
    if (category === 'length') {
      return convertLength(numeric, from as LengthUnit, to as LengthUnit)
    }
    if (category === 'weight') {
      return convertWeight(numeric, from as WeightUnit, to as WeightUnit)
    }
    if (category === 'area') {
      return convertArea(numeric, from as AreaUnit, to as AreaUnit)
    }
    if (category === 'data') {
      return convertDataSize(numeric, from as DataUnit, to as DataUnit)
    }
    return convertTemperature(numeric, from as TempUnit, to as TempUnit)
  }, [category, numeric, from, to])
  const compact = height > 0 && height < 190
  const roomy = height >= 200

  return (
    <div className="flex h-full min-h-0 flex-col">
      <SegmentedControl
        value={category}
        options={CATEGORY_OPTIONS}
        onChange={changeCategory}
        className="shrink-0"
        size="compact"
      />
      <div
        className={cn(
          'flex min-h-0 flex-1 flex-col',
          roomy ? 'justify-evenly' : 'justify-center',
          compact ? 'gap-1.5 py-1' : 'gap-2 py-2',
        )}
      >
        <div className="flex items-center gap-2">
          <Input
            type="number"
            value={value}
            onChange={(event) => update({ value: event.target.value })}
            className={cn('flex-1 text-xs', compact ? 'h-8' : 'h-9')}
          />
          <Select value={from} onValueChange={(next) => update({ from: next })}>
            <SelectTrigger
              className={cn('w-24 text-xs', compact ? 'h-8' : 'h-9')}
              aria-label="从"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {units.map((unit) => (
                <SelectItem key={unit} value={unit}>
                  {labels[unit]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <div
            className={cn(
              'flex-1 rounded-xl bg-tile/60 px-3 text-right text-[13px] tabular-nums text-fg',
              compact ? 'h-8 py-1.5' : 'h-9 py-2',
            )}
          >
            {formatConvertedValue(result)}
          </div>
          <Select value={to} onValueChange={(next) => update({ to: next })}>
            <SelectTrigger
              className={cn('w-24 text-xs', compact ? 'h-8' : 'h-9')}
              aria-label="到"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {units.map((unit) => (
                <SelectItem key={unit} value={unit}>
                  {labels[unit]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {compact ? null : (
        <p className="shrink-0 text-center text-[11px] text-fg-subtle">
          {labels[from]} → {labels[to]}
        </p>
      )}
    </div>
  )
}
