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

interface FieldSpec {
  min: number
  max: number
  label: string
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
  { min: 0, max: 59, label: '分钟' },
  { min: 0, max: 23, label: '小时' },
  { min: 1, max: 31, label: '日期' },
  { min: 1, max: 12, label: '月份', aliases: MONTH_ALIASES },
  { min: 0, max: 7, label: '星期', aliases: WEEKDAY_ALIASES },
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

function parseField(raw: string, spec: FieldSpec): { values?: number[]; error?: string } {
  const text = raw.trim()
  if (!text) return { error: `${spec.label}不能为空` }

  const values = new Set<number>()
  for (const item of text.split(',')) {
    const part = item.trim()
    if (!part) return { error: `${spec.label}格式不正确` }

    const segments = part.split('/')
    if (segments.length > 2) return { error: `${spec.label}步长格式不正确` }
    const [rangeText, stepText] = segments

    let step = 1
    if (stepText !== undefined) {
      if (!/^\d+$/.test(stepText)) return { error: `${spec.label}步长应为正整数` }
      step = Number(stepText)
      if (step < 1) return { error: `${spec.label}步长应大于 0` }
    }

    let start: number
    let end: number
    if (rangeText === '*') {
      start = spec.min
      end = spec.max
    } else if (rangeText.includes('-')) {
      const range = rangeText.split('-')
      if (range.length !== 2) return { error: `${spec.label}范围格式不正确` }
      const from = resolveValue(range[0], spec)
      const to = resolveValue(range[1], spec)
      if (from === null || to === null) return { error: `${spec.label}包含超出范围的值` }
      if (from > to) return { error: `${spec.label}范围起始值不能大于结束值` }
      start = from
      end = to
    } else {
      const single = resolveValue(rangeText, spec)
      if (single === null) return { error: `${spec.label}包含超出范围的值` }
      start = single
      end = stepText === undefined ? single : spec.max
    }

    for (let value = start; value <= end; value += step) values.add(value)
  }

  if (values.size === 0) return { error: `${spec.label}没有有效取值` }
  return { values: [...values].sort((a, b) => a - b) }
}

function invalid(expression: string, error: string): ParsedCron {
  return { expression, valid: false, error, parts: expression ? expression.split(' ') : [] }
}

export function parseCron(input: string): ParsedCron {
  const expression = normalizeExpression(input)
  if (!expression) return invalid(expression, '请输入 Cron 表达式')

  const parts = expression.split(' ')
  if (parts.length !== 5) {
    return invalid(expression, `需要 5 段（分 时 日 月 周），当前为 ${parts.length} 段`)
  }

  const results = parts.map((part, index) => parseField(part, FIELD_SPECS[index]))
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

function weekdayText(part: string): string | null {
  if (part === '1-5') return '工作日'
  if (part === '0,6' || part === '6,0') return '周末'
  if (/^\d$/.test(part)) return `每周${WEEKDAY_LABELS[Number(part) % 7]}`
  if (/^\d-\d$/.test(part)) {
    const [from, to] = part.split('-').map(Number)
    return `每周${WEEKDAY_LABELS[from % 7]}至周${WEEKDAY_LABELS[to % 7]}`
  }
  return null
}

export function describeCron(input: string): string {
  const parsed = parseCron(input)
  if (!parsed.valid) return ''

  const [minute, hour, day, month, weekday] = parsed.parts
  const star = (value: string) => value === '*'
  const simpleMinute = /^\d+$/.test(minute)
  const simpleHour = /^\d+$/.test(hour)
  const minuteStep = minute.match(/^\*\/(\d+)$/)
  const hourStep = hour.match(/^\*\/(\d+)$/)

  if (star(minute) && star(hour) && star(day) && star(month) && star(weekday)) {
    return '每分钟执行'
  }
  if (minuteStep && star(hour) && star(day) && star(month) && star(weekday)) {
    return `每 ${minuteStep[1]} 分钟执行`
  }
  if (simpleMinute && star(hour) && star(day) && star(month) && star(weekday)) {
    return Number(minute) === 0 ? '每小时整点执行' : `每小时第 ${Number(minute)} 分执行`
  }
  if (simpleMinute && hourStep && star(day) && star(month) && star(weekday)) {
    return Number(minute) === 0
      ? `每 ${hourStep[1]} 小时整点执行`
      : `每 ${hourStep[1]} 小时的第 ${Number(minute)} 分执行`
  }

  if (simpleMinute && simpleHour) {
    const time = `${pad(Number(hour))}:${pad(Number(minute))}`
    const weekdayLabel = weekday === '*' ? null : weekdayText(weekday)
    if (star(day) && star(month) && star(weekday)) return `每天 ${time} 执行`
    if (star(day) && star(month) && weekdayLabel) return `${weekdayLabel} ${time} 执行`
    if (star(month) && star(weekday) && /^\d+$/.test(day)) {
      return `每月 ${Number(day)} 日 ${time} 执行`
    }
    if (/^\d+$/.test(month) && /^\d+$/.test(day) && star(weekday)) {
      return `每年 ${Number(month)} 月 ${Number(day)} 日 ${time} 执行`
    }
  }

  const dateBits: string[] = []
  if (month !== '*') dateBits.push(`${month} 月`)
  if (day !== '*') dateBits.push(`${day} 日`)
  if (weekday !== '*') dateBits.push(weekdayText(weekday) ?? `星期 ${weekday}`)

  let clock: string
  if (simpleMinute && simpleHour) {
    clock = `${pad(Number(hour))}:${pad(Number(minute))}`
  } else if (simpleMinute) {
    clock = `每小时第 ${Number(minute)} 分`
  } else if (minuteStep) {
    clock = `每 ${minuteStep[1]} 分钟`
  } else {
    clock = `第 ${minute} 分`
  }
  if (!simpleHour && hourStep) clock = `每 ${hourStep[1]} 小时 ${clock}`

  return `${dateBits.length > 0 ? dateBits.join('') : '每天'} ${clock} 执行`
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
