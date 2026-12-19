export interface CronFields {
  minute: number[]
  hour: number[]
  day: number[]
  month: number[]
  weekday: number[]
}

export interface ParsedCron {
  expression: string
  valid: boolean
  error?: string
  parts: string[]
  fields?: CronFields
}

export type CronTranslator = (
  key: string,
  params?: Record<string, string | number | undefined>,
) => string

interface FieldSpec {
  min: number
  max: number
  key: string
  aliases?: Record<string, number>
}

const MONTH_ALIASES: Record<string, number> = {
  JAN: 1,
  FEB: 2,
  MAR: 3,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
}

const WEEKDAY_ALIASES: Record<string, number> = {
  SUN: 0,
  MON: 1,
  TUE: 2,
  WED: 3,
  THU: 4,
  FRI: 5,
  SAT: 6,
}

const FIELD_SPECS: FieldSpec[] = [
  { min: 0, max: 59, key: 'minute' },
  { min: 0, max: 23, key: 'hour' },
  { min: 1, max: 31, key: 'day' },
  { min: 1, max: 12, key: 'month', aliases: MONTH_ALIASES },
  { min: 0, max: 7, key: 'weekday', aliases: WEEKDAY_ALIASES },
]

const EXPRESSION_ALIASES: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
}

const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六']

const DEFAULT_CRON_TRANSLATOR: CronTranslator = (key, params = {}) => {
  const value = (name: string) => String(params[name] ?? '')
  const fields: Record<string, string> = {
    minute: '分钟',
    hour: '小时',
    day: '日期',
    month: '月份',
    weekday: '星期',
  }
  if (key.startsWith('fields.')) return fields[key.slice('fields.'.length)] ?? key
  const errors: Record<string, string> = {
    emptyExpression: '请输入 Cron 表达式',
    segmentCount: `需要 5 段（分 时 日 月 周），当前为 ${value('count')} 段`,
    fieldEmpty: `${value('field')}不能为空`,
    fieldFormat: `${value('field')}格式不正确`,
    stepFormat: `${value('field')}步长格式不正确`,
    stepPositive: `${value('field')}步长应为正整数`,
    stepGreater: `${value('field')}步长应大于 0`,
    rangeFormat: `${value('field')}范围格式不正确`,
    outOfRange: `${value('field')}包含超出范围的值`,
    rangeOrder: `${value('field')}范围起始值不能大于结束值`,
    noValues: `${value('field')}没有有效取值`,
  }
  if (key.startsWith('errors.')) return errors[key.slice('errors.'.length)] ?? key
  const descriptions: Record<string, string> = {
    everyMinute: '每分钟执行',
    everyMinutes: `每 ${value('count')} 分钟执行`,
    hourly: '每小时整点执行',
    hourlyMinute: `每小时第 ${value('minute')} 分执行`,
    everyHours: `每 ${value('count')} 小时整点执行`,
    everyHoursMinute: `每 ${value('hours')} 小时的第 ${value('minute')} 分执行`,
    daily: `每天 ${value('time')} 执行`,
    weekday: `${value('weekday')} ${value('time')} 执行`,
    monthly: `每月 ${value('day')} 日 ${value('time')} 执行`,
    yearly: `每年 ${value('month')} 月 ${value('day')} 日 ${value('time')} 执行`,
    month: `${value('month')} 月`,
    day: `${value('day')} 日`,
    weekdayFallback: `星期 ${value('weekday')}`,
    everyDay: '每天',
    everyHourMinute: `每小时第 ${value('minute')} 分`,
    minuteStep: `每 ${value('count')} 分钟`,
    minuteOnly: `第 ${value('minute')} 分`,
    hoursWithClock: `每 ${value('count')} 小时 ${value('clock')}`,
    generic: `${value('date')} ${value('clock')} 执行`,
  }
  if (key.startsWith('description.')) return descriptions[key.slice('description.'.length)] ?? key
  const weekday: Record<string, string> = {
    workday: '工作日',
    weekend: '周末',
    single: `每周${value('day')}`,
    range: `每周${value('from')}至周${value('to')}`,
  }
  if (key.startsWith('weekday.')) return weekday[key.slice('weekday.'.length)] ?? key
  return key
}

function normalizeExpression(expression: string) {
  const trimmed = expression.trim().replace(/\s+/g, ' ')
  return EXPRESSION_ALIASES[trimmed.toLowerCase()] ?? trimmed
}

function resolveValue(text: string, spec: FieldSpec) {
  const key = text.trim().toUpperCase()
  const alias = spec.aliases?.[key]
  const value = alias ?? (/^\d+$/.test(key) ? Number(key) : Number.NaN)
  if (!Number.isFinite(value) || value < spec.min || value > spec.max) return null
  return value
}

function parseField(
  raw: string,
  spec: FieldSpec,
  translate: CronTranslator,
): { values?: number[]; error?: string } {
  const text = raw.trim()
  const field = translate(`fields.${spec.key}`)
  if (!text) return { error: translate('errors.fieldEmpty', { field }) }

  const values = new Set<number>()
  for (const item of text.split(',')) {
    const part = item.trim()
    if (!part) return { error: translate('errors.fieldFormat', { field }) }

    const segments = part.split('/')
    if (segments.length > 2) return { error: translate('errors.stepFormat', { field }) }
    const [rangeText, stepText] = segments

    let step = 1
    if (stepText !== undefined) {
      if (!/^\d+$/.test(stepText)) return { error: translate('errors.stepPositive', { field }) }
      step = Number(stepText)
      if (step < 1) return { error: translate('errors.stepGreater', { field }) }
    }

    let start: number
    let end: number
    if (rangeText === '*') {
      start = spec.min
      end = spec.max
    } else if (rangeText.includes('-')) {
      const range = rangeText.split('-')
      if (range.length !== 2) return { error: translate('errors.rangeFormat', { field }) }
      const from = resolveValue(range[0], spec)
      const to = resolveValue(range[1], spec)
      if (from === null || to === null) return { error: translate('errors.outOfRange', { field }) }
      if (from > to) return { error: translate('errors.rangeOrder', { field }) }
      start = from
      end = to
    } else {
      const single = resolveValue(rangeText, spec)
      if (single === null) return { error: translate('errors.outOfRange', { field }) }
      start = single
      end = stepText === undefined ? single : spec.max
    }

    for (let value = start; value <= end; value += step) values.add(value)
  }

  if (values.size === 0) return { error: translate('errors.noValues', { field }) }
  return { values: [...values].sort((a, b) => a - b) }
}

function invalid(expression: string, error: string): ParsedCron {
  return { expression, valid: false, error, parts: expression ? expression.split(' ') : [] }
}

export function parseCron(
  input: string,
  translate: CronTranslator = DEFAULT_CRON_TRANSLATOR,
): ParsedCron {
  const expression = normalizeExpression(input)
  if (!expression) return invalid(expression, translate('errors.emptyExpression'))

  const parts = expression.split(' ')
  if (parts.length !== 5) {
    return invalid(expression, translate('errors.segmentCount', { count: parts.length }))
  }

  const results = parts.map((part, index) => parseField(part, FIELD_SPECS[index], translate))
  const failed = results.find((result) => result.error)
  if (failed?.error) return invalid(expression, failed.error)

  const [minute, hour, day, month, weekdayRaw] = results.map((result) => result.values ?? [])
  const weekday = [...new Set(weekdayRaw.map((value) => (value === 7 ? 0 : value)))].sort(
    (a, b) => a - b,
  )

  return {
    expression,
    valid: true,
    parts,
    fields: { minute, hour, day, month, weekday },
  }
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function weekdayText(part: string, translate: CronTranslator): string | null {
  if (part === '1-5') return translate('weekday.workday')
  if (part === '0,6' || part === '6,0') return translate('weekday.weekend')
  if (/^\d$/.test(part)) {
    return translate('weekday.single', { day: WEEKDAY_LABELS[Number(part) % 7] })
  }
  if (/^\d-\d$/.test(part)) {
    const [from, to] = part.split('-').map(Number)
    return translate('weekday.range', {
      from: WEEKDAY_LABELS[from % 7],
      to: WEEKDAY_LABELS[to % 7],
    })
  }
  return null
}

export function describeCron(
  input: string,
  translate: CronTranslator = DEFAULT_CRON_TRANSLATOR,
): string {
  const parsed = parseCron(input, translate)
  if (!parsed.valid) return ''

  const [minute, hour, day, month, weekday] = parsed.parts
  const star = (value: string) => value === '*'
  const simpleMinute = /^\d+$/.test(minute)
  const simpleHour = /^\d+$/.test(hour)
  const minuteStep = minute.match(/^\*\/(\d+)$/)
  const hourStep = hour.match(/^\*\/(\d+)$/)

  if (star(minute) && star(hour) && star(day) && star(month) && star(weekday)) {
    return translate('description.everyMinute')
  }
  if (minuteStep && star(hour) && star(day) && star(month) && star(weekday)) {
    return translate('description.everyMinutes', { count: minuteStep[1] })
  }
  if (simpleMinute && star(hour) && star(day) && star(month) && star(weekday)) {
    return Number(minute) === 0
      ? translate('description.hourly')
      : translate('description.hourlyMinute', { minute: Number(minute) })
  }
  if (simpleMinute && hourStep && star(day) && star(month) && star(weekday)) {
    return Number(minute) === 0
      ? translate('description.everyHours', { count: hourStep[1] })
      : translate('description.everyHoursMinute', {
          hours: hourStep[1],
          minute: Number(minute),
        })
  }

  if (simpleMinute && simpleHour) {
    const time = `${pad(Number(hour))}:${pad(Number(minute))}`
    const weekdayLabel = weekday === '*' ? null : weekdayText(weekday, translate)
    if (star(day) && star(month) && star(weekday)) {
      return translate('description.daily', { time })
    }
    if (star(day) && star(month) && weekdayLabel) {
      return translate('description.weekday', { weekday: weekdayLabel, time })
    }
    if (star(month) && star(weekday) && /^\d+$/.test(day)) {
      return translate('description.monthly', { day: Number(day), time })
    }
    if (/^\d+$/.test(month) && /^\d+$/.test(day) && star(weekday)) {
      return translate('description.yearly', {
        month: Number(month),
        day: Number(day),
        time,
      })
    }
  }

  const dateBits: string[] = []
  if (month !== '*') dateBits.push(translate('description.month', { month }))
  if (day !== '*') dateBits.push(translate('description.day', { day }))
  if (weekday !== '*') {
    dateBits.push(
      weekdayText(weekday, translate) ??
        translate('description.weekdayFallback', { weekday }),
    )
  }

  let clock: string
  if (simpleMinute && simpleHour) {
    clock = `${pad(Number(hour))}:${pad(Number(minute))}`
  } else if (simpleMinute) {
    clock = translate('description.everyHourMinute', { minute: Number(minute) })
  } else if (minuteStep) {
    clock = translate('description.minuteStep', { count: minuteStep[1] })
  } else {
    clock = translate('description.minuteOnly', { minute })
  }
  if (!simpleHour && hourStep) {
    clock = translate('description.hoursWithClock', { count: hourStep[1], clock })
  }

  return translate('description.generic', {
    date: dateBits.length > 0 ? dateBits.join('') : translate('description.everyDay'),
    clock,
  })
}

export function nextCronRuns(input: string, count = 3, from = new Date()): Date[] {
  const parsed = parseCron(input)
  if (!parsed.valid || !parsed.fields) return []

  const { minute, hour, day, month, weekday } = parsed.fields
  const minuteSet = new Set(minute)
  const hourSet = new Set(hour)
  const daySet = new Set(day)
  const monthSet = new Set(month)
  const weekdaySet = new Set(weekday)

  const dayRestricted = parsed.parts[2] !== '*'
  const weekdayRestricted = parsed.parts[4] !== '*'

  const cursor = new Date(from)
  cursor.setSeconds(0, 0)
  cursor.setMinutes(cursor.getMinutes() + 1)

  const deadline = cursor.getTime() + 4 * 366 * 24 * 60 * 60 * 1000
  const runs: Date[] = []
  let guard = 0

  while (runs.length < count && cursor.getTime() < deadline && guard < 600_000) {
    guard += 1
    if (!monthSet.has(cursor.getMonth() + 1)) {
      cursor.setMonth(cursor.getMonth() + 1, 1)
      cursor.setHours(0, 0, 0, 0)
      continue
    }

    const dayMatches = daySet.has(cursor.getDate())
    const weekdayMatches = weekdaySet.has(cursor.getDay())
    const dateMatches =
      dayRestricted && weekdayRestricted
        ? dayMatches || weekdayMatches
        : dayRestricted
          ? dayMatches
          : weekdayRestricted
            ? weekdayMatches
            : true
    if (!dateMatches) {
      cursor.setDate(cursor.getDate() + 1)
      cursor.setHours(0, 0, 0, 0)
      continue
    }

    if (!hourSet.has(cursor.getHours())) {
      cursor.setHours(cursor.getHours() + 1, 0, 0, 0)
      continue
    }

    if (!minuteSet.has(cursor.getMinutes())) {
      cursor.setMinutes(cursor.getMinutes() + 1, 0, 0)
      continue
    }

    runs.push(new Date(cursor))
    cursor.setMinutes(cursor.getMinutes() + 1, 0, 0)
  }

  return runs
}
