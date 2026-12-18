import { describe, expect, it } from 'vitest'
import { WIDGETS } from '@/widgets/registry'
import {
  createDefaultToolCards,
  createDefaultToolPages,
} from '@/features/tools'
import {
  buildInitialLayout,
  cardTypeOf,
  isGroupItem,
  type ToolSize,
} from '@/lib/model/tools/layout'

const ALL_IDS = WIDGETS.map((card) => card.id)
const SIZES = Object.fromEntries(
  WIDGETS.map((card) => [card.id, card.size]),
) as Record<string, ToolSize>

function visibleCardTypes(page: ReturnType<typeof createDefaultToolPages>[number]) {
  return page.layout.flatMap((item) =>
    isGroupItem(item) ? item.children.map(cardTypeOf) : [cardTypeOf(item.i)],
  )
}

describe('默认工具页', () => {
  it('创建工作页和资讯页', () => {
    const pages = createDefaultToolPages()
    expect(pages.map((page) => page.title)).toEqual(['工作页', '资讯页'])
    expect(pages.map((page) => page.id)).toEqual(['page-1', 'page-2'])
  })

  it('保留工作页当前的卡片位置和尺寸', () => {
    const [work] = createDefaultToolPages()
    const positions = Object.fromEntries(
      work.layout.map((item) => [item.i, [item.x, item.y, item.w, item.h]]),
    )

    expect(positions).toMatchObject({
      memos: [0, 0, 8, 5],
      todos: [8, 0, 4, 5],
      quote: [0, 5, 4, 2],
      weather: [4, 5, 4, 3],
      password: [8, 5, 4, 3],
      converter: [0, 7, 4, 3],
      health: [4, 8, 4, 2],
      'world-clock': [8, 8, 4, 2],
      countdown: [0, 10, 6, 4],
      cron: [0, 14, 12, 4],
      'qq-avatar': [0, 18, 4, 4],
      kfc: [4, 18, 8, 4],
      'clock-display': [0, 22, 4, 4],
      'group#1': [6, 10, 6, 4],
    })
  })

  it('保留资讯页当前的卡片位置、尺寸和合并组', () => {
    const [, info] = createDefaultToolPages()
    const positions = Object.fromEntries(
      info.layout.map((item) => [item.i, [item.x, item.y, item.w, item.h]]),
    )

    expect(positions).toMatchObject({
      '60s': [0, 0, 7, 6],
      bili: [0, 6, 4, 3],
      toutiao: [0, 9, 4, 3],
      history: [4, 6, 8, 6],
      douban: [0, 12, 6, 6],
      'epic-games': [6, 12, 6, 3],
      'group#1': [6, 15, 6, 3],
      'group#2': [7, 0, 5, 6],
    })

    const itAi = info.layout.find((item) => item.i === 'group#1')
    const hot = info.layout.find((item) => item.i === 'group#2')
    expect(itAi?.children).toEqual(['it', 'ai'])
    expect(itAi?.activeId).toBe('it')
    expect(hot?.children).toEqual(['douyin', 'rednote', 'zhihu', 'baidu', 'weibo'])
    expect(hot?.activeId).toBe('douyin')
  })

  it('所有卡片恰好分配到两个页面一次', () => {
    const pages = createDefaultToolPages()
    const types = pages.flatMap(visibleCardTypes)
    expect(new Set(types)).toEqual(new Set(ALL_IDS))
    expect(types).toHaveLength(ALL_IDS.length)
  })

  it('跨页卡片写入隐藏列表', () => {
    const [work, info] = createDefaultToolPages()
    expect(new Set(work.hidden)).toEqual(
      new Set(visibleCardTypes(info)),
    )
    expect(new Set(info.hidden)).toEqual(
      new Set(work.layout.flatMap((item) =>
        isGroupItem(item) ? item.children.map(cardTypeOf) : [cardTypeOf(item.i)],
      )),
    )
  })

  it('页面归一化时不会把另一页的卡片自动补回来', () => {
    const pages = createDefaultToolPages()
    const normalized = pages.map((page) => ({
      ...page,
      layout: buildInitialLayout(
        ALL_IDS,
        SIZES,
        page.layout,
        page.hidden,
        ALL_IDS,
      ),
    }))

    expect(normalized[0].layout).toEqual(pages[0].layout)
    expect(normalized[1].layout).toEqual(pages[1].layout)
  })

  it('默认保留世界时钟的单时钟展示', () => {
    expect(createDefaultToolCards()).toEqual({
      'world-clock': { type: 'world-clock', data: { view: 'focus' }, v: 1 },
    })
  })
})
