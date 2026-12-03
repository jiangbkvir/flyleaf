import { describe, expect, it } from 'vitest'
import { kfcEndpoint, normalizeKfc } from '@/lib/api/kfc'

describe('疯狂星期四 API', () => {
  it('拼接 60s kfc 接口地址', () => {
    expect(kfcEndpoint('https://60s.example.com/')).toBe(
      'https://60s.example.com/v2/kfc',
    )
  })

  it('归一化 60s 文案响应', () => {
    expect(normalizeKfc({ index: 131, kfc: '  今天是疯狂星期四  ' })).toEqual({
      index: 131,
      text: '今天是疯狂星期四',
    })
    expect(
      normalizeKfc({ data: { index: 7, kfc: '  接口包裹响应  ' } }),
    ).toEqual({ index: 7, text: '接口包裹响应' })
  })

  it('兼容纯文本与非法响应', () => {
    expect(normalizeKfc('  文案  ')).toEqual({ index: 0, text: '文案' })
    expect(normalizeKfc({ index: 'bad', text: '' })).toEqual({
      index: 0,
      text: '',
    })
    expect(normalizeKfc(null)).toEqual({ index: 0, text: '' })
  })
})
