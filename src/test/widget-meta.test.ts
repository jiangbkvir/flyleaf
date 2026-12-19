import { describe, expect, it } from 'vitest'
import { SIXTY_FEEDS } from '@/lib/api/sixty'
import { WIDGETS } from '@/widgets/registry'

describe('工具卡片最大行高', () => {
  it('每张卡片都声明了不小于默认高度的最大行数', () => {
    for (const card of WIDGETS) {
      expect(card.maxRows, card.id).toBeGreaterThanOrEqual(card.size.h)
    }
  })

  it('固定内容型卡片不会被无限拉高', () => {
    const maxRowsById = new Map(WIDGETS.map((card) => [card.id, card.maxRows]))
    expect(maxRowsById.get('converter')).toBe(4)
    expect(maxRowsById.get('health')).toBe(4)
    expect(maxRowsById.get('password')).toBe(4)
    expect(maxRowsById.get('qq-avatar')).toBe(4)
    expect(maxRowsById.get('ip-lookup')).toBe(6)
    expect(maxRowsById.get('phone-lookup')).toBe(5)
    expect(maxRowsById.get('kfc')).toBe(6)
    expect(maxRowsById.get('world-clock')).toBe(10)
    expect(maxRowsById.get('clock-display')).toBe(10)
    expect(maxRowsById.get('douban')).toBe(10)
  })

  it('列表和长文本卡片跟随可用高度伸展', () => {
    const fillHeightById = new Map(WIDGETS.map((card) => [card.id, card.fillHeight]))
    for (const id of [
      'quote',
      'kfc',
      'weather',
      'douban',
      'epic-games',
      'countdown',
      'world-clock',
      'clock-display',
      'memos',
      'todos',
    ]) {
      expect(fillHeightById.get(id), id).toBe(true)
    }
  })

  it('固定表单卡片保留最大高度', () => {
    const fillHeightById = new Map(WIDGETS.map((card) => [card.id, card.fillHeight]))
    for (const id of [
      'password',
      'converter',
      'health',
      'cron',
      'qr-generator',
      'qr-decoder',
      'qq-avatar',
      'ip-lookup',
      'phone-lookup',
    ]) {
      expect(fillHeightById.get(id), id).toBeFalsy()
    }
    for (const feed of SIXTY_FEEDS) {
      expect(fillHeightById.get(feed.id), feed.id).toBeFalsy()
    }
  })
})
