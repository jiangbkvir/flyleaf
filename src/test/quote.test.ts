import { describe, expect, it } from 'vitest'
import {
  DEFAULT_QUOTE_API,
  normalizeQuoteApi,
  quoteEndpoint,
} from '@/lib/api/quote'

describe('每日一言 API 地址', () => {
  it('空地址回退到默认 api.diaomao.icu', () => {
    expect(normalizeQuoteApi('')).toBe(DEFAULT_QUOTE_API)
    expect(normalizeQuoteApi('   ')).toBe(DEFAULT_QUOTE_API)
    expect(normalizeQuoteApi(undefined)).toBe(DEFAULT_QUOTE_API)
  })

  it('移除地址末尾多余的斜杠', () => {
    expect(normalizeQuoteApi('https://api.diaomao.icu///')).toBe(DEFAULT_QUOTE_API)
    expect(normalizeQuoteApi('https://60s.example.com/')).toBe('https://60s.example.com')
  })

  it('拼接 hitokoto 接口与编码参数', () => {
    expect(quoteEndpoint('https://api.diaomao.icu')).toBe(
      'https://api.diaomao.icu/v2/hitokoto',
    )
    expect(quoteEndpoint('https://api.diaomao.icu', 'text')).toBe(
      'https://api.diaomao.icu/v2/hitokoto?encoding=text',
    )
    expect(quoteEndpoint('https://api.diaomao.icu', 'markdown')).toBe(
      'https://api.diaomao.icu/v2/hitokoto?encoding=markdown',
    )
  })
})
