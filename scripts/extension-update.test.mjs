// @vitest-environment node

import { describe, expect, it, vi } from 'vitest'
import {
  handleExtensionInstalled,
  reloadExtensionTabsOnUpdate,
  shouldReloadExtensionTabsOnInstall,
} from '../extension/extension-update.js'

describe('扩展更新后的标签页刷新', () => {
  it('只刷新当前扩展页面所属的有效标签页并去重', async () => {
    const getContexts = vi.fn().mockResolvedValue([
      { contextType: 'TAB', tabId: 7 },
      { contextType: 'TAB', tabId: 7 },
      { contextType: 'TAB', tabId: 12 },
      { contextType: 'TAB', tabId: -1 },
      { contextType: 'TAB', tabId: 1.5 },
      { contextType: 'TAB' },
      null,
    ])
    const reload = vi.fn().mockResolvedValue(undefined)

    await expect(
      reloadExtensionTabsOnUpdate({ getContexts }, { reload }),
    ).resolves.toBe(2)
    expect(getContexts).toHaveBeenCalledWith({ contextTypes: ['TAB'] })
    expect(reload.mock.calls).toEqual([[7], [12]])
  })

  it('单个标签页刷新失败不会阻止其他标签页刷新', async () => {
    const runtime = {
      getContexts: vi.fn().mockResolvedValue([
        { tabId: 1 },
        { tabId: 2 },
        { tabId: 3 },
      ]),
    }
    const reload = vi.fn((tabId) => {
      if (tabId === 1) throw new Error('sync failure')
      if (tabId === 2) return Promise.reject(new Error('async failure'))
      return Promise.resolve()
    })

    await expect(reloadExtensionTabsOnUpdate(runtime, { reload })).resolves.toBe(3)
    expect(reload.mock.calls).toEqual([[1], [2], [3]])
  })

  it('旧版浏览器缺少 getContexts 时安全跳过刷新', async () => {
    const reload = vi.fn()

    await expect(reloadExtensionTabsOnUpdate({}, { reload })).resolves.toBe(0)
    expect(reload).not.toHaveBeenCalled()
  })

  it('无法读取扩展上下文时安全跳过刷新', async () => {
    const reload = vi.fn()
    const runtime = {
      getContexts: vi.fn().mockRejectedValue(new Error('unavailable')),
    }

    await expect(reloadExtensionTabsOnUpdate(runtime, { reload })).resolves.toBe(0)
    expect(reload).not.toHaveBeenCalled()
  })

  it('仅在扩展更新完成时触发刷新', async () => {
    const runtime = {
      getContexts: vi.fn().mockResolvedValue([{ tabId: 5 }]),
    }
    const reload = vi.fn().mockResolvedValue(undefined)

    expect(shouldReloadExtensionTabsOnInstall({ reason: 'install' })).toBe(false)
    expect(shouldReloadExtensionTabsOnInstall({ reason: 'update' })).toBe(true)
    await expect(
      handleExtensionInstalled({ reason: 'install' }, runtime, { reload }),
    ).resolves.toBe(0)
    expect(runtime.getContexts).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()

    await expect(
      handleExtensionInstalled({ reason: 'update' }, runtime, { reload }),
    ).resolves.toBe(1)
    expect(runtime.getContexts).toHaveBeenCalledTimes(1)
    expect(reload).toHaveBeenCalledWith(5)
  })
})
