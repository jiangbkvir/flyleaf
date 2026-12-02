import { describe, expect, it } from 'vitest'
import { TOOL_CATALOG } from '@/features/tools/tool-catalog'

describe('工具卡片最大行高', () => {
  it('每张卡片都声明了不小于默认高度的最大行数', () => {
    for (const card of TOOL_CATALOG) {
      expect(card.maxRows, card.id).toBeGreaterThanOrEqual(card.size.h)
    }
  })

  it('固定内容型卡片不会被无限拉高', () => {
    const maxRowsById = new Map(TOOL_CATALOG.map((card) => [card.id, card.maxRows]))
    expect(maxRowsById.get('converter')).toBe(4)
    expect(maxRowsById.get('health')).toBe(4)
    expect(maxRowsById.get('password')).toBe(4)
    expect(maxRowsById.get('world-clock')).toBe(10)
  })
})
