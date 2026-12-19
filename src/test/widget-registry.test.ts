import { describe, expect, it } from 'vitest'
import { SIXTY_FEEDS } from '@/lib/api/sixty'
import {
  AUTO_ADD_WIDGET_IDS,
  DEFAULT_WIDGET_SIZES,
  WIDGETS,
  WIDGET_GROUPS,
  getWidget,
} from '@/widgets/registry'

const EXPECTED_IDS = [
  ...SIXTY_FEEDS.map((feed) => feed.id),
  'quote',
  'kfc',
  'weather',
  'douban',
  'epic-games',
  'password',
  'countdown',
  'converter',
  'health',
  'cron',
  'world-clock',
  'clock-display',
  'qr-generator',
  'qr-decoder',
  'qq-avatar',
  'ip-lookup',
  'phone-lookup',
  'memos',
  'todos',
]

describe('小组件注册表', () => {
  it('保留全部组件及顺序', () => {
    expect(WIDGETS.map((definition) => definition.id)).toEqual(EXPECTED_IDS)
  })

  it('组件 id 唯一且都有可用尺寸', () => {
    expect(new Set(WIDGETS.map((definition) => definition.id)).size).toBe(WIDGETS.length)
    for (const definition of WIDGETS) {
      expect(definition.maxRows, definition.id).toBeGreaterThanOrEqual(definition.size.h)
      expect(definition.size.w, definition.id).toBeGreaterThan(0)
      expect(definition.size.h, definition.id).toBeGreaterThan(0)
    }
  })

  it('默认尺寸表与组件声明一致', () => {
    for (const definition of WIDGETS) {
      expect(DEFAULT_WIDGET_SIZES[definition.id]).toEqual(definition.size)
      expect(getWidget(definition.id)).toBe(definition)
    }
  })

  it('只有热榜、时间展示与查询组件不自动添加', () => {
    const hotIds = SIXTY_FEEDS.filter((feed) => feed.kind === 'hot').map(
      (feed) => feed.id,
    )
    const manualIds = ['clock-display', 'ip-lookup', 'phone-lookup']
    expect(AUTO_ADD_WIDGET_IDS).toEqual(
      EXPECTED_IDS.filter(
        (id) => !hotIds.includes(id) && !manualIds.includes(id),
      ),
    )
    for (const hotId of hotIds) {
      expect(getWidget(hotId)?.autoAdd).toBe(false)
    }
    for (const id of manualIds) {
      expect(getWidget(id)?.autoAdd).toBe(false)
    }
  })

  it('组件分类菜单覆盖全部组件且不重复', () => {
    const groupedIds = WIDGET_GROUPS.flatMap((group) =>
      group.widgets.map((definition) => definition.id),
    )
    expect(new Set(groupedIds)).toEqual(new Set(EXPECTED_IDS))
    expect(groupedIds).toHaveLength(WIDGETS.length)
  })
})
