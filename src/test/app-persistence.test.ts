import { describe, expect, it } from 'vitest'
import {
  consumeWriteSkip,
  createWriteSkipState,
} from '@/store/app/persistence'

describe('应用持久化写入守卫', () => {
  it('没有初始数据时首次变更正常写入', () => {
    const state = createWriteSkipState(false)

    expect(consumeWriteSkip(state, 'settings')).toBe(false)
    expect(consumeWriteSkip(state, 'sites')).toBe(false)
  })

  it('使用初始数据时每个数据域只跳过首次写入', () => {
    const state = createWriteSkipState(true)

    expect(consumeWriteSkip(state, 'settings')).toBe(true)
    expect(consumeWriteSkip(state, 'settings')).toBe(false)
    expect(consumeWriteSkip(state, 'sites')).toBe(true)
    expect(consumeWriteSkip(state, 'engines')).toBe(true)
    expect(consumeWriteSkip(state, 'board')).toBe(true)
    expect(consumeWriteSkip(state, 'tools')).toBe(true)
  })
})
