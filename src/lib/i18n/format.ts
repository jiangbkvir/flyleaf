import type { SupportedLocale } from '@/types'

type DateInput = Date | number | string

function toDate(value: DateInput) {
  return value instanceof Date ? value : new Date(value)
}

export function createFormatters(locale: SupportedLocale) {
  return {
    formatDate(
      value: DateInput,
      options: Intl.DateTimeFormatOptions = {},
    ): string {
      return new Intl.DateTimeFormat(locale, options).format(toDate(value))
    },
    formatTime(
      value: DateInput,
      options: Intl.DateTimeFormatOptions = {
        hour: '2-digit',
        minute: '2-digit',
      },
    ): string {
      return new Intl.DateTimeFormat(locale, options).format(toDate(value))
    },
    formatDateTime(
      value: DateInput,
      options: Intl.DateTimeFormatOptions = {},
    ): string {
      return new Intl.DateTimeFormat(locale, options).format(toDate(value))
    },
    formatNumber(
      value: number,
      options: Intl.NumberFormatOptions = {},
    ): string {
      return new Intl.NumberFormat(locale, options).format(value)
    },
    formatRelativeTime(
      value: number,
      unit: Intl.RelativeTimeFormatUnit,
      options: Intl.RelativeTimeFormatOptions = {},
    ): string {
      return new Intl.RelativeTimeFormat(locale, options).format(value, unit)
    },
    formatList(
      values: readonly string[],
      options: Intl.ListFormatOptions = {},
    ): string {
      return new Intl.ListFormat(locale, options).format(values)
    },
    collator(options: Intl.CollatorOptions = {}) {
      return new Intl.Collator(locale, options)
    },
  }
}

export type I18nFormatters = ReturnType<typeof createFormatters>
