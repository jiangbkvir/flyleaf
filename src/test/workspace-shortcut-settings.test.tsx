import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import type { Settings } from '@/types'

const appState = vi.hoisted(() => ({
  value: {} as Record<string, unknown>,
}))

vi.mock('@/store/app-store', () => ({
  useApp: () => appState.value,
}))

import { ShortcutSettingsSection } from '@/features/settings'

function cloneSettings(): Settings {
  return JSON.parse(JSON.stringify(DEFAULT_SETTINGS)) as Settings
}

function applySettingsUpdater(callIndex = -1) {
  const setSettings = appState.value.setSettings as ReturnType<typeof vi.fn>
  const calls = setSettings.mock.calls
  const call =
    callIndex < 0 ? calls[calls.length - 1] : calls[callIndex]
  const updater = call?.[0] as (
    current: Settings,
  ) => Settings
  return updater(appState.value.settings as Settings)
}

beforeEach(() => {
  vi.clearAllMocks()
  appState.value = {
    settings: cloneSettings(),
    setSettings: vi.fn(),
  }
})

afterEach(() => {
  cleanup()
})

describe('快捷键设置分组', () => {
  it('展示三个动作的默认绑定', () => {
    render(<ShortcutSettingsSection />)

    expect(screen.getByRole('heading', { name: '快捷键' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '修改上一处 / 上一页快捷键' }),
    ).toHaveTextContent('←')
    expect(
      screen.getByRole('button', { name: '修改下一处 / 下一页快捷键' }),
    ).toHaveTextContent('→')
    expect(
      screen.getByRole('button', { name: '修改聚焦搜索框快捷键' }),
    ).toHaveTextContent('/')
  })

  it('录入单键和组合键，保存后退出录制状态', () => {
    const { rerender } = render(<ShortcutSettingsSection />)

    fireEvent.click(
      screen.getByRole('button', { name: '修改上一处 / 上一页快捷键' }),
    )
    expect(
      screen.getByRole('button', { name: '修改上一处 / 上一页快捷键' }),
    ).toHaveAttribute('aria-pressed', 'true')

    fireEvent.keyDown(window, { key: 'k' })
    expect(applySettingsUpdater().shortcuts?.previous).toEqual({
      key: 'k',
      modifiers: [],
    })
    expect(
      screen.getByRole('button', { name: '修改上一处 / 上一页快捷键' }),
    ).toHaveAttribute('aria-pressed', 'false')

    appState.value.setSettings = vi.fn()
    rerender(<ShortcutSettingsSection />)
    fireEvent.click(
      screen.getByRole('button', { name: '修改聚焦搜索框快捷键' }),
    )
    fireEvent.keyDown(window, { key: 'K', ctrlKey: true, shiftKey: true })
    expect(applySettingsUpdater().shortcuts?.focusSearch).toEqual({
      key: 'k',
      modifiers: ['ctrl', 'shift'],
    })
  })

  it('纯修饰键不保存，Escape 可取消录入', () => {
    render(<ShortcutSettingsSection />)
    const record = screen.getByRole('button', {
      name: '修改下一处 / 下一页快捷键',
    })

    fireEvent.click(record)
    fireEvent.keyDown(window, { key: 'Shift', shiftKey: true })
    expect(appState.value.setSettings).not.toHaveBeenCalled()
    expect(record).toHaveAttribute('aria-pressed', 'true')

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(record).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('status')).toHaveTextContent(
      '点击按键后重新录入，支持单键或组合键。',
    )
  })

  it('重复绑定会提示冲突动作并拒绝保存', () => {
    render(<ShortcutSettingsSection />)

    fireEvent.click(
      screen.getByRole('button', { name: '修改上一处 / 上一页快捷键' }),
    )
    fireEvent.keyDown(window, { key: 'ArrowRight' })

    expect(appState.value.setSettings).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent(
      '该按键已被“下一处 / 下一页”使用',
    )
    expect(
      screen.getByRole('button', { name: '修改上一处 / 上一页快捷键' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('支持清空、单项恢复默认与全部恢复默认', () => {
    appState.value.settings = {
      ...cloneSettings(),
      shortcuts: {
        previous: { key: 'k', modifiers: ['ctrl'] },
        next: null,
      },
    }
    render(<ShortcutSettingsSection />)

    fireEvent.click(
      screen.getByRole('button', { name: '清空上一处 / 上一页快捷键' }),
    )
    expect(applySettingsUpdater().shortcuts?.previous).toBeNull()

    fireEvent.click(
      screen.getByRole('button', { name: '恢复上一处 / 上一页默认快捷键' }),
    )
    expect(applySettingsUpdater().shortcuts?.previous).toBeUndefined()

    fireEvent.click(screen.getByRole('button', { name: '全部恢复默认' }))
    expect(applySettingsUpdater().shortcuts).toEqual({})
  })
})
