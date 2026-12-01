import type { ClockDateFormat } from '@/types'

export const DEFAULT_DATE_FORMAT: ClockDateFormat = 'monthDay'

export const DATE_FORMAT_OPTIONS: Array<{
  value: ClockDateFormat
  label: string
  example: string
}> = [
  { value: 'monthDay', label: '月日', example: '11月30日' },
  { value: 'cn', label: '年月日', example: '2026年11月30日' },
  { value: 'dash', label: 'YYYY-MM-DD', example: '2026-11-30' },
  { value: 'slash', label: 'YYYY/MM/DD', example: '2026/11/30' },
  { value: 'compact', label: 'YYYYMMDD', example: '20261130' },
]
