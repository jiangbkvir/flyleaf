import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { applyBackup, applyFullProfile } from '@/lib/storage/backup'
import { emptyBoard } from '@/lib/model/board/board'
import { emptyToolsData } from '@/lib/model/tools/data'
import type {
  BackupFile,
  BoardData,
  BookmarkCategory,
  SearchEngine,
  Settings,
  SiteData,
  ToolsData,
} from '@/types'

function category(id: string, name: string): BookmarkCategory {
  return {
    id,
    name,
    order: 0,
    visible: true,
    groups: [
      {
        id: `${id}-group`,
        name: '默认分组',
        order: 0,
        visible: true,
        links: [
          {
            id: `${id}-link`,
            title: name,
            url: `https://${id}.example.com`,
            order: 0,
            visible: true,
          },
        ],
      },
    ],
  }
}

const currentSettings: Settings = {
  ...DEFAULT_SETTINGS,
  appearance: { ...DEFAULT_SETTINGS.appearance, accent: '#112233' },
}
const backupSettings: Settings = {
  ...DEFAULT_SETTINGS,
  appearance: { ...DEFAULT_SETTINGS.appearance, accent: '#abcdef' },
}
const currentSites: SiteData = {
  schemaVersion: 1,
  categories: [category('a', '当前分类')],
}
const backupSites: SiteData = {
  schemaVersion: 1,
  categories: [category('a', '备份中的同名分类'), category('b', '新增分类')],
}
const currentEngines: SearchEngine[] = [
  { ...BUILTIN_ENGINES[0], id: 'current-engine', order: 0 },
]
const backupEngines: SearchEngine[] = [
  { ...BUILTIN_ENGINES[0], id: 'current-engine', order: 0 },
  { ...BUILTIN_ENGINES[0], id: 'new-engine', order: 1 },
]
const currentBoard: BoardData = {
  schemaVersion: 1,
  memos: [
    {
      id: 'current-memo',
      content: '当前备忘',
      createdAt: 1,
      updatedAt: 1,
      order: 0,
    },
  ],
  todos: [],
}
const backupBoard: BoardData = {
  schemaVersion: 1,
  memos: [
    {
      id: 'backup-memo',
      content: '备份备忘',
      createdAt: 2,
      updatedAt: 2,
      order: 0,
    },
  ],
  todos: [
    {
      id: 'backup-todo',
      text: '备份待办',
      done: false,
      createdAt: 2,
      order: 0,
    },
  ],
}
const currentTools: ToolsData = {
  ...emptyToolsData(),
  pages: [
    {
      id: 'page-1',
      title: '当前布局',
      layout: [{ i: 'weather', x: 0, y: 0, w: 4, h: 4 }],
      hidden: [],
    },
  ],
  activePageId: 'page-1',
  cards: { weather: { type: 'weather', data: { city: '北京' } } },
}
const backupTools: ToolsData = {
  ...emptyToolsData(),
  pages: [
    {
      id: 'page-1',
      title: '备份布局',
      layout: [{ i: 'cron', x: 0, y: 0, w: 6, h: 4 }],
      hidden: [],
    },
  ],
  activePageId: 'page-1',
  cards: {
    weather: { type: 'weather', data: { city: '上海' } },
    cron: { type: 'cron', data: { parts: ['0', '9', '*', '*', '*'] } },
  },
}
const backup: BackupFile = {
  app: 'flyleaf',
  schemaVersion: 1,
  exportedAt: '2026-12-01T00:00:00.000Z',
  settings: backupSettings,
  sites: backupSites,
  engines: backupEngines,
  board: backupBoard,
  tools: backupTools,
}

describe('备份导入', () => {
  it('合并导入保留当前设置，只补充不存在的分类和引擎', () => {
    const result = applyBackup(
      {
        settings: currentSettings,
        sites: currentSites,
        engines: currentEngines,
        board: currentBoard,
        tools: currentTools,
      },
      backup,
      'merge',
    )

    expect(result.settings).toBe(currentSettings)
    expect(result.sites.categories.map((item) => item.id)).toEqual(['a', 'b'])
    expect(result.sites.categories[0]).toStrictEqual(currentSites.categories[0])
    expect(result.sites.categories[1].name).toBe('新增分类')
    expect(result.engines.map((item) => item.id)).toEqual(['current-engine', 'new-engine'])
    expect(result.engines[0]).toStrictEqual(currentEngines[0])
    expect(result.board).toBe(currentBoard)
    expect(result.tools.cards.weather.data.city).toBe('北京')
    expect(result.tools.cards.cron).toBeDefined()
    expect(result.tools.pages[0].layout[0].i).toBe('weather')
  })

  it('覆盖导入使用备份中的全部数据', () => {
    const result = applyBackup(
      {
        settings: currentSettings,
        sites: currentSites,
        engines: currentEngines,
        board: currentBoard,
        tools: currentTools,
      },
      backup,
      'replace',
    )

    expect(result.settings).toBe(backupSettings)
    expect(result.sites).toBe(backupSites)
    expect(result.engines).toBe(backupEngines)
    expect(result.board).toBe(backupBoard)
    expect(result.tools).toBe(backupTools)
  })

  it('兼容旧备份：清空看板并保留当前工具', () => {
    const result = applyBackup(
      {
        settings: currentSettings,
        sites: currentSites,
        engines: currentEngines,
        board: currentBoard,
        tools: currentTools,
      },
      { ...backup, board: undefined, tools: undefined },
      'replace',
    )

    expect(result.board).toEqual({ schemaVersion: 1, memos: [], todos: [] })
    expect(result.tools).toBe(currentTools)
  })
})

describe('完整账户快照替换', () => {
  it('完整快照正常替换全部数据域', () => {
    const result = applyFullProfile({
      settings: backupSettings,
      sites: backupSites,
      engines: backupEngines,
      board: backupBoard,
      tools: backupTools,
    })

    expect(result.settings).toBe(backupSettings)
    expect(result.sites).toBe(backupSites)
    expect(result.engines).toBe(backupEngines)
    expect(result.board).toBe(backupBoard)
    expect(result.tools).toBe(backupTools)
  })

  it('缺失看板或工具时使用空数据，不继承当前快照', () => {
    const result = applyFullProfile({
      settings: backupSettings,
      sites: backupSites,
      engines: backupEngines,
    })

    expect(result.settings).toBe(backupSettings)
    expect(result.sites).toBe(backupSites)
    expect(result.engines).toBe(backupEngines)
    expect(result.board).toEqual(emptyBoard())
    expect(result.board).not.toBe(currentBoard)
    expect(result.tools).toEqual(emptyToolsData())
    expect(result.tools).not.toBe(currentTools)
  })
})
