import { describe, expect, it } from 'vitest'
import {
  activeToolPageIndex,
  moveWorkspace,
} from '@/lib/model/workspace/sequence'

describe('首页与工具页本地切换', () => {
  it('从左到右依次经过首页、全部工具页，再回到首页', () => {
    expect(moveWorkspace('home', 0, 3, 'next')).toEqual({
      view: 'tools',
      pageIndex: 0,
    })
    expect(moveWorkspace('tools', 0, 3, 'next')).toEqual({
      view: 'tools',
      pageIndex: 1,
    })
    expect(moveWorkspace('tools', 1, 3, 'next')).toEqual({
      view: 'tools',
      pageIndex: 2,
    })
    expect(moveWorkspace('tools', 2, 3, 'next')).toEqual({ view: 'home' })
  })

  it('反方向完全倒序，并从第一个工具页回到首页', () => {
    expect(moveWorkspace('home', 0, 3, 'previous')).toEqual({
      view: 'tools',
      pageIndex: 2,
    })
    expect(moveWorkspace('tools', 2, 3, 'previous')).toEqual({
      view: 'tools',
      pageIndex: 1,
    })
    expect(moveWorkspace('tools', 1, 3, 'previous')).toEqual({
      view: 'tools',
      pageIndex: 0,
    })
    expect(moveWorkspace('tools', 0, 3, 'previous')).toEqual({ view: 'home' })
  })

  it('单个工具页可以从两个方向进出', () => {
    expect(moveWorkspace('home', 0, 1, 'next')).toEqual({
      view: 'tools',
      pageIndex: 0,
    })
    expect(moveWorkspace('home', 0, 1, 'previous')).toEqual({
      view: 'tools',
      pageIndex: 0,
    })
    expect(moveWorkspace('tools', 0, 1, 'next')).toEqual({ view: 'home' })
    expect(moveWorkspace('tools', 0, 1, 'previous')).toEqual({ view: 'home' })
  })

  it('没有工具页时保持首页，不生成无效目标', () => {
    expect(moveWorkspace('home', 0, 0, 'next')).toEqual({ view: 'home' })
    expect(moveWorkspace('tools', 0, 0, 'previous')).toEqual({ view: 'home' })
  })

  it('失效的当前页索引会回到有效范围', () => {
    const pages = [
      { id: 'first' },
      { id: 'last' },
    ]
    expect(activeToolPageIndex({ pages, activePageId: 'missing' } as never)).toBe(0)
    expect(moveWorkspace('tools', 99, 2, 'next')).toEqual({ view: 'home' })
    expect(moveWorkspace('tools', -8, 2, 'previous')).toEqual({ view: 'home' })
  })
})
