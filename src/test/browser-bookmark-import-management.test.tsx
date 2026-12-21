import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LocalizedError } from '@/lib/i18n/errors'
import { useDataManagement } from '../features/settings/hooks/use-data-management'
import type { AppContextValue } from '@/store/app/types'
import type { BookmarkCategory } from '@/types'

const mocks = vi.hoisted(() => ({
  applyBookmarksOnly: vi.fn(),
  importBackup: vi.fn(),
  readBrowserBookmarks: vi.fn(),
  toast: {
    error: vi.fn(),
    info: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
  },
}))

const appState = vi.hoisted(() => ({
  value: null as unknown as AppContextValue,
}))

vi.mock('@/store/app-store', () => ({
  useApp: () => appState.value,
}))

vi.mock('@/lib/platform/extension-bookmarks', () => ({
  readBrowserBookmarks: mocks.readBrowserBookmarks,
}))

vi.mock('sonner', () => ({ toast: mocks.toast }))

const EXISTING: BookmarkCategory = {
  id: 'existing',
  name: '已有',
  order: 0,
  visible: true,
  groups: [
    {
      id: 'existing-group',
      name: '首页',
      order: 0,
      visible: true,
      links: [
        {
          id: 'existing-link',
          title: '已有站点',
          url: 'https://existing.example.com/',
          order: 0,
          visible: true,
        },
      ],
    },
  ],
}

const BROWSER_BOOKMARKS = [
  {
    title: 'Bookmarks Bar',
    children: [
      {
        type: 'folder' as const,
        title: '文档',
        children: [
          {
            type: 'link' as const,
            title: '工作表',
            href: 'https://sheet.example.com/',
          },
          {
            type: 'link' as const,
            title: '代码库',
            href: 'https://code.example.com/',
          },
        ],
      },
    ],
  },
]

function ManagementHarness() {
  const data = useDataManagement()
  const firstLinkId =
    data.chromePending?.categories[0]?.groups[0]?.links[0]?.id

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          void data.onBrowserBookmarks()
        }}
      >
        读取书签
      </button>
      <span data-testid="pending">
        {data.chromePending ? 'open' : 'closed'}
      </span>
      <span data-testid="selected-count">
        {data.selectedBookmarkIds.size}
      </span>
      <button
        type="button"
        disabled={!firstLinkId}
        onClick={() => {
          if (firstLinkId) data.setSelectedBookmarkIds(new Set([firstLinkId]))
        }}
      >
        只选第一项
      </button>
      <button type="button" onClick={data.onChromeImport}>
        确认导入
      </button>
      <button
        type="button"
        onClick={() => data.setChromePending(null)}
      >
        关闭预览
      </button>
    </div>
  )
}

function setAppState(overrides: Partial<AppContextValue> = {}) {
  appState.value = {
    settings: {},
    sites: {
      schemaVersion: 1,
      categories: [EXISTING],
    },
    engines: [],
    dataReady: true,
    createBackup: vi.fn(),
    importBackup: mocks.importBackup,
    applyBookmarksOnly: mocks.applyBookmarksOnly,
    resetAll: vi.fn(async () => undefined),
    ...overrides,
  } as AppContextValue
}

beforeEach(() => {
  vi.clearAllMocks()
  setAppState()
})

afterEach(() => {
  cleanup()
})

describe('扩展一键导入流程', () => {
  it('权限被拒绝时不打开预览、不写入任何书签', async () => {
    mocks.readBrowserBookmarks.mockRejectedValue(
      new LocalizedError('未获得书签权限，已取消导入'),
    )
    render(<ManagementHarness />)

    fireEvent.click(screen.getByRole('button', { name: '读取书签' }))

    await waitFor(() => {
      expect(mocks.toast.error).toHaveBeenCalledWith(
        '未获得书签权限，已取消导入',
      )
    })
    expect(screen.getByTestId('pending')).toHaveTextContent('closed')
    expect(mocks.applyBookmarksOnly).not.toHaveBeenCalled()
  })

  it('读取成功后默认全选，关闭预览不会导入', async () => {
    mocks.readBrowserBookmarks.mockResolvedValue(BROWSER_BOOKMARKS)
    render(<ManagementHarness />)

    fireEvent.click(screen.getByRole('button', { name: '读取书签' }))

    await waitFor(() => {
      expect(screen.getByTestId('pending')).toHaveTextContent('open')
    })
    expect(screen.getByTestId('selected-count')).toHaveTextContent('2')

    fireEvent.click(screen.getByRole('button', { name: '关闭预览' }))

    expect(screen.getByTestId('pending')).toHaveTextContent('closed')
    expect(mocks.applyBookmarksOnly).not.toHaveBeenCalled()
  })

  it('只合并勾选书签，不调用整份备份替换或覆盖其他数据', async () => {
    mocks.readBrowserBookmarks.mockResolvedValue(BROWSER_BOOKMARKS)
    render(<ManagementHarness />)

    fireEvent.click(screen.getByRole('button', { name: '读取书签' }))
    await waitFor(() => {
      expect(screen.getByTestId('pending')).toHaveTextContent('open')
    })

    fireEvent.click(screen.getByRole('button', { name: '只选第一项' }))
    fireEvent.click(screen.getByRole('button', { name: '确认导入' }))

    expect(mocks.applyBookmarksOnly).toHaveBeenCalledTimes(1)
    const categories = mocks.applyBookmarksOnly.mock.calls[0][0] as BookmarkCategory[]
    expect(categories.map((category) => category.name)).toEqual([
      '已有',
      'Bookmarks Bar',
    ])
    expect(categories[1].groups[0].links.map((link) => link.url)).toEqual([
      'https://sheet.example.com/',
    ])
    expect(categories[0]).toEqual(EXISTING)
    expect(mocks.importBackup).not.toHaveBeenCalled()
    expect(screen.getByTestId('pending')).toHaveTextContent('closed')
  })

  it('数据尚未水合时阻止读取，避免覆盖异步恢复的数据', () => {
    setAppState({ dataReady: false })
    render(<ManagementHarness />)

    fireEvent.click(screen.getByRole('button', { name: '读取书签' }))

    expect(mocks.readBrowserBookmarks).not.toHaveBeenCalled()
    expect(mocks.toast.info).toHaveBeenCalled()
    expect(mocks.applyBookmarksOnly).not.toHaveBeenCalled()
  })
})
