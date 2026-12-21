import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useWorkspaceShortcuts } from '@/app/shell/use-workspace-shortcuts'
import {
  DEFAULT_WORKSPACE_SHORTCUTS,
  findShortcutConflict,
  matchWorkspaceShortcut,
  resetAllShortcuts,
  resetShortcutBinding,
  resolveWorkspaceShortcuts,
  setShortcutBinding,
  shortcutBindingFromEvent,
} from '@/lib/model/workspace/shortcuts'
import { isWorkspaceShortcutBlocked } from '@/lib/platform/workspace-shortcuts'
import { settingsSchema } from '@/lib/storage/schema'
import { DEFAULT_SETTINGS } from '@/config/defaults'

function keyboard(
  key: string,
  modifiers: Partial<
    Pick<KeyboardEvent, 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>
  > = {},
  code?: string,
) {
  return {
    key,
    code,
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    metaKey: false,
    ...modifiers,
  }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('工作区快捷键', () => {
  it('旧设置直接获得左右方向键和斜杠默认值', () => {
    expect(resolveWorkspaceShortcuts()).toEqual(DEFAULT_WORKSPACE_SHORTCUTS)
    expect(matchWorkspaceShortcut(undefined, keyboard('ArrowLeft'))).toBe(
      'previous',
    )
    expect(matchWorkspaceShortcut(undefined, keyboard('ArrowRight'))).toBe('next')
    expect(matchWorkspaceShortcut(undefined, keyboard('/'))).toBe('focusSearch')
  })

  it('标准方向键与 NumLock 开启时发出相同 key 的小键盘方向键一致', () => {
    expect(
      matchWorkspaceShortcut(
        undefined,
        keyboard('ArrowRight', {}, 'Numpad6'),
      ),
    ).toBe('next')
    expect(
      matchWorkspaceShortcut(
        undefined,
        keyboard('ArrowLeft', {}, 'Numpad4'),
      ),
    ).toBe('previous')
  })

  it('组合键必须完整匹配修饰键，不能误触默认方向键', () => {
    expect(
      matchWorkspaceShortcut(undefined, keyboard('ArrowRight', { altKey: true })),
    ).toBeNull()
    const settings = setShortcutBinding(undefined, 'next', {
      key: 'k',
      modifiers: ['ctrl', 'shift'],
    })
    expect(
      matchWorkspaceShortcut(
        settings,
        keyboard('K', { ctrlKey: true, shiftKey: true }),
      ),
    ).toBe('next')
    expect(
      matchWorkspaceShortcut(settings, keyboard('k', { ctrlKey: true })),
    ).toBeNull()
  })

  it('可以清空、恢复单项默认值或全部恢复默认', () => {
    const cleared = setShortcutBinding(undefined, 'next', null)
    expect(resolveWorkspaceShortcuts(cleared).next).toBeNull()
    expect(matchWorkspaceShortcut(cleared, keyboard('ArrowRight'))).toBeNull()

    const reset = resetShortcutBinding(cleared, 'next')
    expect(resolveWorkspaceShortcuts(reset).next).toEqual(
      DEFAULT_WORKSPACE_SHORTCUTS.next,
    )
    expect(resolveWorkspaceShortcuts(resetAllShortcuts())).toEqual(
      DEFAULT_WORKSPACE_SHORTCUTS,
    )
  })

  it('拒绝与另一个动作重复的绑定', () => {
    expect(
      findShortcutConflict(undefined, 'focusSearch', {
        key: 'ArrowRight',
        modifiers: [],
      }),
    ).toBe('next')
    expect(
      findShortcutConflict(undefined, 'next', {
        key: 'k',
        modifiers: ['ctrl'],
      }),
    ).toBeNull()
  })

  it('修饰键、输入法占位键和未知键不能保存为绑定', () => {
    expect(shortcutBindingFromEvent(keyboard('Shift'))).toBeNull()
    expect(shortcutBindingFromEvent(keyboard('Process'))).toBeNull()
    expect(shortcutBindingFromEvent(keyboard('Unidentified'))).toBeNull()
    expect(shortcutBindingFromEvent(keyboard(' '))).toEqual({
      key: 'Space',
      modifiers: [],
    })
  })
})

describe('工作区快捷键优先级', () => {
  it.each(['input', 'textarea', 'select', '[contenteditable="true"]'])(
    '焦点位于可编辑控件 %s 时不触发',
    (selector) => {
      let element: HTMLElement
      if (selector === 'input') {
        element = document.createElement('input')
      } else if (selector === 'textarea') {
        element = document.createElement('textarea')
      } else if (selector === 'select') {
        element = document.createElement('select')
      } else {
        element = document.createElement('div')
        element.setAttribute('contenteditable', 'true')
      }
      document.body.append(element)
      expect(
        isWorkspaceShortcutBlocked({
          target: element,
          isComposing: false,
          keyCode: 0,
          defaultPrevented: false,
        }),
      ).toBe(true)
    },
  )

  it('输入法组合、弹窗、菜单、滑块和明确忽略区域都不触发', () => {
    expect(
      isWorkspaceShortcutBlocked({
        target: document.body,
        isComposing: true,
        keyCode: 229,
        defaultPrevented: false,
      }),
    ).toBe(true)

    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'dialog')
    dialog.setAttribute('data-state', 'open')
    document.body.append(dialog)
    expect(
      isWorkspaceShortcutBlocked({
        target: document.body,
        isComposing: false,
        keyCode: 0,
        defaultPrevented: false,
      }),
    ).toBe(true)

    dialog.remove()
    const slider = document.createElement('div')
    slider.setAttribute('role', 'slider')
    document.body.append(slider)
    expect(
      isWorkspaceShortcutBlocked({
        target: slider,
        isComposing: false,
        keyCode: 0,
        defaultPrevented: false,
      }),
    ).toBe(true)
  })

  it('时钟全屏、普通弹窗与拖拽排序区域同样优先于快捷键', () => {
    const fullscreen = document.createElement('div')
    fullscreen.setAttribute('role', 'dialog')
    fullscreen.setAttribute('aria-modal', 'true')
    document.body.append(fullscreen)
    expect(
      isWorkspaceShortcutBlocked({
        target: document.body,
        isComposing: false,
        keyCode: 0,
        defaultPrevented: false,
      }),
    ).toBe(true)

    fullscreen.setAttribute('data-state', 'closed')
    expect(
      isWorkspaceShortcutBlocked({
        target: document.body,
        isComposing: false,
        keyCode: 0,
        defaultPrevented: false,
      }),
    ).toBe(false)
    fullscreen.remove()

    const sortable = document.createElement('div')
    sortable.setAttribute('aria-roledescription', 'sortable')
    document.body.append(sortable)
    expect(
      isWorkspaceShortcutBlocked({
        target: sortable,
        isComposing: false,
        keyCode: 0,
        defaultPrevented: false,
      }),
    ).toBe(true)
  })
})

describe('工作区快捷键监听', () => {
  it('长按产生的重复事件不会连续切换', () => {
    const onAction = vi.fn()
    renderHook(() =>
      useWorkspaceShortcuts({ settings: undefined, onAction }),
    )

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    expect(onAction).toHaveBeenCalledTimes(1)

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', repeat: true }),
    )
    expect(onAction).toHaveBeenCalledTimes(1)
  })

  it('匹配时阻止默认行为，输入框聚焦时不触发', () => {
    const onAction = vi.fn()
    renderHook(() =>
      useWorkspaceShortcuts({ settings: undefined, onAction }),
    )

    const event = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      cancelable: true,
    })
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(onAction).toHaveBeenCalledWith('next')

    onAction.mockClear()
    const input = document.createElement('input')
    document.body.append(input)
    input.focus()
    const blockedEvent = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      cancelable: true,
    })
    window.dispatchEvent(blockedEvent)
    expect(blockedEvent.defaultPrevented).toBe(false)
    expect(onAction).not.toHaveBeenCalled()
  })
})

describe('快捷键设置兼容性', () => {
  it('默认设置与包含明确空绑定的新设置都能通过 schema', () => {
    expect(settingsSchema.safeParse(DEFAULT_SETTINGS).success).toBe(true)
    expect(
      settingsSchema.safeParse({
        ...DEFAULT_SETTINGS,
        shortcuts: { previous: null, next: { key: 'k', modifiers: ['ctrl'] } },
      }).success,
    ).toBe(true)
  })

  it('不带 shortcuts 的旧设置仍能读取', () => {
    const legacy = JSON.parse(JSON.stringify(DEFAULT_SETTINGS))
    delete legacy.shortcuts
    const parsed = settingsSchema.parse(legacy)
    expect(parsed.shortcuts).toBeUndefined()
  })
})
