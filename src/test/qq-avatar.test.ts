import { describe, expect, it } from 'vitest'
import {
  isValidQq,
  normalizeQq,
  qqAvatarFallbackUrl,
  qqAvatarUrl,
} from '@/lib/model/widgets/qq-avatar'

describe('QQ 号规范化', () => {
  it('只保留数字并截断到 12 位', () => {
    expect(normalizeQq(' QQ: 10001 ')).toBe('10001')
    expect(normalizeQq('123456789012345')).toBe('123456789012')
    expect(normalizeQq('abc')).toBe('')
  })

  it('支持全角数字', () => {
    expect(normalizeQq('１２３４５６')).toBe('123456')
  })
})

describe('QQ 号校验', () => {
  it('接受 5 到 12 位且不以 0 开头的号码', () => {
    expect(isValidQq('10001')).toBe(true)
    expect(isValidQq('123456789012')).toBe(true)
    expect(isValidQq(' 123456 ')).toBe(true)
  })

  it('拒绝过短、以 0 开头或没有数字的输入', () => {
    expect(isValidQq('')).toBe(false)
    expect(isValidQq('1000')).toBe(false)
    expect(isValidQq('010001')).toBe(false)
    expect(isValidQq('abcdef')).toBe(false)
  })
})

describe('QQ 头像地址', () => {
  it('生成默认 640 高清头像地址', () => {
    expect(qqAvatarUrl(' 10001 ')).toBe(
      'https://q1.qlogo.cn/g?b=qq&nk=10001&s=640',
    )
  })

  it('支持指定尺寸并生成备用地址', () => {
    expect(qqAvatarUrl('10001', 100)).toBe(
      'https://q1.qlogo.cn/g?b=qq&nk=10001&s=100',
    )
    expect(qqAvatarFallbackUrl('10001')).toBe(
      'https://q.qlogo.cn/headimg_dl?dst_uin=10001&spec=640&img_type=jpg',
    )
  })
})
