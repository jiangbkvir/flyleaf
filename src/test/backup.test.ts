import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { applyBackup } from '@/lib/backup'
import type {
  BackupFile,
  BookmarkCategory,
  SearchEngine,
  Settings,
  SiteData,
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
const backup: BackupFile = {
  app: 'flyleaf',
  schemaVersion: 1,
  exportedAt: '2026-12-01T00:00:00.000Z',
  settings: backupSettings,
  sites: backupSites,
  engines: backupEngines,
}

describe('备份导入', () => {
  it('合并导入保留当前设置，只补充不存在的分类和引擎', () => {
    const result = applyBackup(
      { settings: currentSettings, sites: currentSites, engines: currentEngines },
      backup,
      'merge',
    )

    expect(result.settings).toBe(currentSettings)
    expect(result.sites.categories.map((item) => item.id)).toEqual(['a', 'b'])
    expect(result.sites.categories[0]).toStrictEqual(currentSites.categories[0])
    expect(result.sites.categories[1].name).toBe('新增分类')
    expect(result.engines.map((item) => item.id)).toEqual(['current-engine', 'new-engine'])
    expect(result.engines[0]).toStrictEqual(currentEngines[0])
  })

  it('覆盖导入使用备份中的全部数据', () => {
    const result = applyBackup(
      { settings: currentSettings, sites: currentSites, engines: currentEngines },
      backup,
      'replace',
    )

    expect(result.settings).toBe(backupSettings)
    expect(result.sites).toBe(backupSites)
    expect(result.engines).toBe(backupEngines)
  })
})
