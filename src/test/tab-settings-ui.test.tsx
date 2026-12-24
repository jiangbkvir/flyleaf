import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TabSettingsSection } from '@/features/settings'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { AppProvider, useApp } from '@/store/app-store'
import { TAB_TITLE_MAX_LENGTH } from '@/types/tab'

const saveMediaMock = vi.hoisted(() => vi.fn(async (record: unknown) => record))
const deleteMediaMock = vi.hoisted(() => vi.fn(async () => undefined))
const normalizeFaviconMock = vi.hoisted(() => vi.fn())

vi.mock('@/lib/storage/media-store', () => ({
  saveMedia: saveMediaMock,
  deleteMedia: deleteMediaMock,
}))
vi.mock('@/lib/model/favicon/favicon-media', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/model/favicon/favicon-media')>()
  return {
    ...original,
    normalizeFaviconFile: normalizeFaviconMock,
  }
})

vi.mock('@/lib/storage/app-data', () => ({
  loadBoardData: vi.fn(async () => ({ schemaVersion: 1, memos: [], todos: [] })),
  loadToolsData: vi.fn(async () => ({ schemaVersion: 1, pages: [], activePageId: '', cards: {} })),
  saveBoardData: vi.fn(),
  saveToolsData: vi.fn(),
  clearAppDocuments: vi.fn(),
}))
vi.mock('@/lib/storage/document-store', () => ({
  readDocument: vi.fn(async () => null),
  writeDocument: vi.fn(async () => ({ ok: true })),
  clearDocuments: vi.fn(async () => undefined),
}))

function SettingsProbe() {
  const { settings } = useApp()
  return (
    <>
      <output data-testid="favicon-id">
        {settings.appearance.favicon?.mediaId ?? ''}
      </output>
      <output data-testid="tab-title">
        {settings.appearance.tabTitle ?? ''}
      </output>
    </>
  )
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
  saveMediaMock.mockClear()
  deleteMediaMock.mockClear()
  normalizeFaviconMock.mockReset()
  normalizeFaviconMock.mockResolvedValue({
    id: 'media_custom_icon',
    name: 'favicon.png',
    type: 'image/png',
    size: 4,
    blob: new Blob(['png']),
    createdAt: 1,
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('外观设置中的标签页配置', () => {
  it('编辑标签页标题、收起空格并恢复默认标题', () => {
    render(
      <AppProvider
        initialData={{
          settings: DEFAULT_SETTINGS,
          sites: { schemaVersion: 1, categories: [] },
          engines: [],
        }}
        persist={false}
      >
        <TabSettingsSection />
        <SettingsProbe />
      </AppProvider>,
    )

    const input = screen.getByLabelText('标签页标题')
    fireEvent.change(input, { target: { value: '  我的工作台  ' } })
    expect(screen.getByTestId('tab-title').textContent).toBe('  我的工作台  ')

    fireEvent.blur(input)
    expect(screen.getByTestId('tab-title').textContent).toBe('我的工作台')

    fireEvent.click(screen.getByRole('button', { name: '恢复默认标题' }))
    expect(screen.getByTestId('tab-title')).toHaveTextContent('')
  })

  it('限制标题长度', () => {
    render(
      <AppProvider
        initialData={{
          settings: DEFAULT_SETTINGS,
          sites: { schemaVersion: 1, categories: [] },
          engines: [],
        }}
        persist={false}
      >
        <TabSettingsSection />
        <SettingsProbe />
      </AppProvider>,
    )

    const input = screen.getByLabelText('标签页标题')
    expect(input).toHaveAttribute('maxlength', String(TAB_TITLE_MAX_LENGTH))
    fireEvent.change(input, { target: { value: '长'.repeat(TAB_TITLE_MAX_LENGTH + 10) } })
    expect(screen.getByTestId('tab-title').textContent).toBe('长'.repeat(TAB_TITLE_MAX_LENGTH))
  })

  it('上传后写入媒体 ID，恢复默认时删除媒体', async () => {
    render(
      <AppProvider
        initialData={{
          settings: DEFAULT_SETTINGS,
          sites: { schemaVersion: 1, categories: [] },
          engines: [],
        }}
        persist={false}
      >
        <TabSettingsSection />
        <SettingsProbe />
      </AppProvider>,
    )

    const file = new File(['png'], 'icon.png', { type: 'image/png' })
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')
    if (!input) throw new Error('missing favicon file input')
    fireEvent.change(input, { target: { files: [file] } })

    await waitFor(() => expect(screen.getByTestId('favicon-id')).toHaveTextContent('media_custom_icon'))
    expect(saveMediaMock).toHaveBeenCalledOnce()

    fireEvent.click(screen.getByRole('button', { name: '恢复默认图标' }))
    await waitFor(() => expect(screen.getByTestId('favicon-id')).toHaveTextContent(''))
    expect(deleteMediaMock).toHaveBeenCalledWith('media_custom_icon')
  })
})
