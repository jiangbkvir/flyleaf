import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { emptyBoard } from '@/lib/model/board/board'
import { emptyToolsData } from '@/lib/model/tools/data'
import { AppProvider, useApp } from '@/store/app-store'
import type { ToolsData } from '@/types'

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

vi.mock('@/lib/model/tools/data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/model/tools/data')>()
  return {
    ...actual,
    readToolsData: readToolsDataMock,
  }
})

function SnapshotProbe() {
  const { board, tools } = useApp()
  return (
    <>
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

beforeEach(() => {
  readToolsDataMock.mockReset()
  readToolsDataMock.mockReturnValue(localTools)
})

afterEach(() => {
  cleanup()
})

describe('AppProvider 初始快照隔离', () => {
  it('传入 initialData 时缺失的看板和工具使用空值，不读取本地工具', () => {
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

    expect(readToolsDataMock).not.toHaveBeenCalled()
    expect(renderedState().board).toEqual(emptyBoard())
    expect(renderedState().tools).toEqual(emptyToolsData())
  })

  it('未传入 initialData 时仍读取本地工具数据', () => {
    render(
      <AppProvider persist={false}>
        <SnapshotProbe />
      </AppProvider>,
    )

    expect(readToolsDataMock).toHaveBeenCalledTimes(1)
    expect(renderedState().tools).toEqual(localTools)
  })
})
