import { describe, expect, it } from 'vitest'
import { dailyColumnCount, skeletonCount, visibleListCount } from '@/features/tools/card-fit'

describe('visibleListCount', () => {
  it('按可用高度计算可见条数', () => {
    expect(visibleListCount(125, 32)).toBe(3)
    expect(visibleListCount(401, 32, 10)).toBe(10)
  })

  it('异常高度回退到默认值并遵守上限', () => {
    expect(visibleListCount(0, 32, 8, 5)).toBe(5)
    expect(visibleListCount(Number.NaN, 32, 3, 6)).toBe(3)
  })
})

describe('dailyColumnCount', () => {
  it('根据宽度切换 1/2/3 栏', () => {
    expect(dailyColumnCount(320)).toBe(1)
    expect(dailyColumnCount(600)).toBe(2)
    expect(dailyColumnCount(960)).toBe(3)
  })

  it('未知宽度使用两栏', () => {
    expect(dailyColumnCount(0)).toBe(2)
  })
})

describe('skeletonCount', () => {
  it('按高度与栏数估算骨架数量', () => {
    expect(skeletonCount(400, 2, 15)).toBe(15)
    expect(skeletonCount(84, 1)).toBe(3)
  })

  it('未知高度使用回退数量', () => {
    expect(skeletonCount(0, 2, 15, 6)).toBe(6)
  })
})
