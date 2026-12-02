export const DEFAULT_QUOTE_API = 'https://api.diaomao.icu'

export function normalizeQuoteApi(input?: string): string {
  const value = (input ?? '').trim().replace(/\/+$/, '')
  return value || DEFAULT_QUOTE_API
}

export function quoteEndpoint(
  api?: string,
  encoding: 'json' | 'text' | 'markdown' = 'json',
): string {
  const base = `${normalizeQuoteApi(api)}/v2/hitokoto`
  return encoding === 'json' ? base : `${base}?encoding=${encoding}`
}
