import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { emptyBoard } from '@/lib/model/board/board'
import { emptyToolsData } from '@/lib/model/tools/data'
import { AppProvider, useApp } from '@/store/app-store'
import type { BoardData, ToolsData } from '@/types'

const localTools: ToolsData = {
  ...emptyToolsData(),
  pages: [
    {
      id: 'local-page',
      title: '本地工具',
      layout: [{ i: 'weather', x: 0, y: 0, w: 4, h: 4 }],
      hidden: [],
    },
  ],
  activePageId: 'local-page',
  cards: {
    weather: { type: 'weather', data: { city: '北京' } },
  },
}

const readToolsDataMock = vi.hoisted(() => vi.fn())
const loadBoardDataMock = vi.hoisted(() => vi.fn())
const loadToolsDataMock = vi.hoisted(() => vi.fn())
const saveBoardDataMock = vi.hoisted(() =>
  vi.fn(async (data: BoardData) => ({ ok: true, data })),
)
const saveToolsDataMock = vi.hoisted(() =>
  vi.fn(async (data: ToolsData) => ({ ok: true, data })),
)

vi.mock('@/lib/storage/app-data', () => ({
  loadBoardData: loadBoardDataMock,
  loadToolsData: loadToolsDataMock,
  saveBoardData: saveBoardDataMock,
  saveToolsData: saveToolsDataMock,
  clearAppDocuments: vi.fn(),
}))

function SnapshotProbe() {
  const { board, tools, dataReady } = useApp()
  return (
    <>
      <output data-testid="ready">{String(dataReady)}</output>
      <output data-testid="board">{JSON.stringify(board)}</output>
      <output data-testid="tools">{JSON.stringify(tools)}</output>
    </>
  )
}

function renderedState() {
  return {
    board: JSON.parse(screen.getByTestId('board').textContent ?? 'null'),
    tools: JSON.parse(screen.getByTestId('tools').textContent ?? 'null'),
  }
}

function BoardEditor() {
  const { addMemo } = useApp()
  return (
    <button type="button" onClick={() => addMemo('本地修改')}>
      添加备忘录
    </button>
  )
}

let capturedApp: ReturnType<typeof useApp> | undefined

function CaptureApp() {
  capturedApp = useApp()
  return null
}

beforeEach(() => {
  capturedApp = undefined
  readToolsDataMock.mockReset()
  loadBoardDataMock.mockReset()
  loadToolsDataMock.mockReset()
  saveBoardDataMock.mockReset()
  saveToolsDataMock.mockReset()
  readToolsDataMock.mockReturnValue(localTools)
  loadBoardDataMock.mockResolvedValue(emptyBoard())
  loadToolsDataMock.mockResolvedValue(localTools)
  saveBoardDataMock.mockImplementation(async (data: BoardData) => ({
    ok: true,
    data,
  }))
  saveToolsDataMock.mockImplementation(async (data: ToolsData) => ({
    ok: true,
    data,
  }))
})

afterEach(() => {
  cleanup()
})

describe('AppProvider 初始快照隔离', () => {
  it('传入 initialData 时缺失的看板和工具使用空值，不读取本地 IndexedDB', () => {
    render(
      <AppProvider
        initialData={{
          settings: DEFAULT_SETTINGS,
          sites: SEED_SITES,
          engines: BUILTIN_ENGINES,
        }}
        persist={false}
      >
        <SnapshotProbe />
      </AppProvider>,
    )

    expect(loadBoardDataMock).not.toHaveBeenCalled()
    expect(loadToolsDataMock).not.toHaveBeenCalled()
    expect(screen.getByTestId('ready')).toHaveTextContent('true')
    expect(renderedState().board).toEqual(emptyBoard())
    expect(renderedState().tools).toEqual(emptyToolsData())
  })

  it('未传入 initialData 时从 IndexedDB 异步水合并标记数据就绪', async () => {
    render(
      <AppProvider persist={false}>
        <SnapshotProbe />
      </AppProvider>,
    )

    expect(screen.getByTestId('ready')).toHaveTextContent('false')
    expect(loadBoardDataMock).toHaveBeenCalledTimes(1)
    expect(loadToolsDataMock).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByTestId('ready')).toHaveTextContent('true'))
    expect(renderedState()).toEqual({
      board: emptyBoard(),
      tools: localTools,
    })
  })

  it('异步水合结果不会在首屏回写 IndexedDB', async () => {
    render(
      <AppProvider>
        <SnapshotProbe />
      </AppProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('ready')).toHaveTextContent('true'))
    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 200))
    })

    expect(saveBoardDataMock).not.toHaveBeenCalled()
    expect(saveToolsDataMock).not.toHaveBeenCalled()
  })

  it('水合期间用户修改看板时，旧快照不会覆盖本地修改', async () => {
    let resolveBoard!: (value: ReturnType<typeof emptyBoard>) => void
    const pendingBoard = new Promise<ReturnType<typeof emptyBoard>>((resolve) => {
      resolveBoard = resolve
    })
    loadBoardDataMock.mockReturnValue(pendingBoard)

    render(
      <AppProvider persist={false}>
        <BoardEditor />
        <SnapshotProbe />
      </AppProvider>,
    )

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '添加备忘录' }))
      await Promise.resolve()
    })
    await act(async () => {
      resolveBoard(emptyBoard())
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(renderedState().board.memos[0]?.content).toBe('本地修改')
    expect(renderedState().tools).toEqual(localTools)
    expect(screen.getByTestId('ready')).toHaveTextContent('true')
  })

  it('水合结果与用户修改在同一批次返回时仍保留用户修改', async () => {
    let resolveBoard!: (value: ReturnType<typeof emptyBoard>) => void
    const pendingBoard = new Promise<ReturnType<typeof emptyBoard>>((resolve) => {
      resolveBoard = resolve
    })
    loadBoardDataMock.mockReturnValue(pendingBoard)

    render(
      <AppProvider persist={false}>
        <CaptureApp />
        <SnapshotProbe />
      </AppProvider>,
    )

    expect(capturedApp).toBeDefined()
    await act(async () => {
      capturedApp?.addMemo('同批次修改')
      resolveBoard(emptyBoard())
      await Promise.resolve()
      await Promise.resolve()
    })

    await waitFor(() => expect(screen.getByTestId('ready')).toHaveTextContent('true'))
    expect(renderedState().board.memos[0]?.content).toBe('同批次修改')
    expect(renderedState().tools).toEqual(localTools)
  })
})
