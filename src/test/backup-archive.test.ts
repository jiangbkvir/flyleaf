import { describe, expect, it } from 'vitest'
import { strToU8, unzipSync, zipSync } from 'fflate'
import { buildBackupArchive, parseBackupArchive } from '@/lib/storage/backup-archive'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { emptyBoard } from '@/lib/model/board/board'
import { emptyToolsData } from '@/lib/model/tools/data'
import type { BackupFile } from '@/types'

const backup: BackupFile = {
  app: 'flyleaf',
  schemaVersion: 1,
  exportedAt: '2026-12-02T00:00:00.000Z',
  settings: DEFAULT_SETTINGS,
  sites: { schemaVersion: 1, categories: [] },
  engines: BUILTIN_ENGINES.slice(0, 2),
  board: {
    ...emptyBoard(),
    memos: [
      {
        id: 'memo-1',
        content: '测试备忘',
        createdAt: 1,
        updatedAt: 2,
        order: 0,
      },
    ],
  },
  tools: {
    ...emptyToolsData(),
    pages: [
      {
        id: 'page-1',
        title: '首页',
        layout: [
          { i: 'weather', x: 0, y: 0, w: 4, h: 3 },
          {
            i: 'group#1',
            x: 4,
            y: 0,
            w: 6,
            h: 4,
            children: ['weather', 'card/with space'],
            activeId: 'card/with space',
          },
        ],
        hidden: [],
      },
    ],
    activePageId: 'page-1',
    cards: {
      weather: { type: 'weather', data: { city: '上海' } },
      'card/with space': {
        type: 'cron',
        name: '定时任务',
        data: { parts: ['0', '9', '*', '*', '*'] },
      },
      'group#1': { type: 'group', name: '组合', data: {} },
    },
  },
}

describe('ZIP 备份', () => {
  it('可以完整往返设置、书签、工具布局和卡片配置', () => {
    const result = parseBackupArchive(buildBackupArchive(backup))

    expect(result.warnings).toEqual([])
    expect(result.backup.settings).toEqual(backup.settings)
    expect(result.backup.sites).toEqual(backup.sites)
    expect(result.backup.engines).toEqual(backup.engines)
    expect(result.backup.board).toEqual(backup.board)
    expect(result.backup.tools?.pages).toEqual(backup.tools?.pages)
    expect(result.backup.tools?.cards.weather).toEqual({ type: 'weather', data: { city: '上海' } })
    expect(result.backup.tools?.cards['card/with space']).toBeDefined()
    expect(result.backup.tools?.cards['group#1']).toEqual({
      type: 'group',
      name: '组合',
      data: {},
    })
    expect(result.backup.tools?.cards['card/with space'].name).toBe('定时任务')
  })

  it('单张卡片损坏时只跳过该卡片', () => {
    const files = unzipSync(buildBackupArchive(backup))
    files['tools/cards/weather.json'] = strToU8('{broken')

    const result = parseBackupArchive(zipSync(files))

    expect(result.warnings.some((item) => item.includes('weather'))).toBe(true)
    expect(result.backup.tools?.cards.weather).toBeUndefined()
    expect(result.backup.tools?.cards['card/with space']).toBeDefined()
  })

  it('缺少 manifest 时拒绝导入', () => {
    const files = unzipSync(buildBackupArchive(backup))
    delete files['manifest.json']

    expect(() => parseBackupArchive(zipSync(files))).toThrow('manifest.json')
  })
})
