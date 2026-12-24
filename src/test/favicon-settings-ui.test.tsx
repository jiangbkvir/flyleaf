import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FaviconSettingsSection } from '@/features/settings'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { AppProvider, useApp } from '@/store/app-store'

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
  return <output data-testid="favicon-id">{settings.appearance.favicon?.mediaId ?? ''}</output>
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

describe('外观设置中的自定义 favicon', () => {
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
        <FaviconSettingsSection />
        <SettingsProbe />
      </AppProvider>,
    )

    const file = new File(['png'], 'icon.png', { type: 'image/png' })
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')
    if (!input) throw new Error('missing favicon file input')
    fireEvent.change(input, { target: { files: [file] } })

    await waitFor(() => expect(screen.getByTestId('favicon-id')).toHaveTextContent('media_custom_icon'))
    expect(saveMediaMock).toHaveBeenCalledOnce()

    fireEvent.click(screen.getAllByRole('button', { name: '恢复默认图标' })[0])
    await waitFor(() => expect(screen.getByTestId('favicon-id')).toHaveTextContent(''))
    expect(deleteMediaMock).toHaveBeenCalledWith('media_custom_icon')
  })
})
