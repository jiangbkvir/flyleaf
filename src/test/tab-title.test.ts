import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { emptyBoard } from '@/lib/model/board/board'
import { customMediaIds, stripTransientUrls } from '@/lib/model/share/share'
import { emptyToolsData } from '@/lib/model/tools/data'
import {
  normalizeTabTitle,
  workspaceTabTitle,
} from '@/lib/model/appearance/tab-title'
import { settingsSchema } from '@/lib/storage/schema'
import { TAB_TITLE_MAX_LENGTH } from '@/types/tab'

function settingsWithTitle(tabTitle?: string) {
  return {
    ...DEFAULT_SETTINGS,
    appearance: {
      ...DEFAULT_SETTINGS.appearance,
      tabTitle,
    },
  }
}

describe('自定义标签页标题', () => {
  it('去除首尾空格，留空时回退到当前语言的默认标题', () => {
    expect(normalizeTabTitle('  我的导航  ')).toBe('我的导航')
    expect(normalizeTabTitle('   ')).toBeUndefined()
    expect(workspaceTabTitle('  我的导航  ', '扉页 Flyleaf')).toBe('我的导航')
    expect(workspaceTabTitle('   ', '扉页 Flyleaf')).toBe('扉页 Flyleaf')
  })

  it('旧配置无需标题字段，新配置拒绝超过上限的标题', () => {
    expect(settingsSchema.safeParse(DEFAULT_SETTINGS).success).toBe(true)
    expect(settingsSchema.safeParse(settingsWithTitle('我的工作台')).success).toBe(true)
    expect(
      settingsSchema.safeParse(
        settingsWithTitle('长'.repeat(TAB_TITLE_MAX_LENGTH + 1)),
      ).success,
    ).toBe(false)
  })

  it('账户同步快照保留标签页标题', () => {
    const payload = {
      settings: settingsWithTitle('我的工作台'),
      sites: SEED_SITES,
      engines: BUILTIN_ENGINES,
      board: emptyBoard(),
      tools: emptyToolsData(),
    }

    expect(stripTransientUrls(payload).settings.appearance.tabTitle).toBe('我的工作台')
    expect(customMediaIds(payload.settings)).toEqual([])
  })
})
