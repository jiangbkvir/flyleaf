import { DEFAULT_DATE_FORMAT } from '@/config/clock'
import type { ClockDateFormat } from '@/types'

function pad(value: number) {
  return String(value).padStart(2, '0')
}

export function formatClockDate(
  date: Date,
  format: ClockDateFormat | undefined,
): string {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()

  switch (format ?? DEFAULT_DATE_FORMAT) {
    case 'cn':
      return `${year}年${month}月${day}日`
    case 'dash':
      return `${year}-${pad(month)}-${pad(day)}`
    case 'slash':
      return `${year}/${pad(month)}/${pad(day)}`
    case 'compact':
      return `${year}${pad(month)}${pad(day)}`
    default:
      return `${month}月${day}日`
  }
}
