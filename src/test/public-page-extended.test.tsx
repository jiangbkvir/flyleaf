import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { emptyBoard } from '@/lib/model/board/board'
import { PublicPage } from '@/features/public'
import type { PublicProfile, ToolsData } from '@/types'

const getPublicProfileMock = vi.hoisted(() => vi.fn())

vi.mock('@/lib/api/cloud', () => ({
  getPublicProfile: getPublicProfileMock,
}))

vi.mock('@/features/wallpaper', () => ({
  BackgroundLayer: () => <div data-testid="public-background" />,
}))

vi.mock('@/features/header', () => ({
  Header: ({
    ownerName,
    extraAction,
  }: {
    ownerName?: string
    extraAction?: React.ReactNode
  }) => (
    <header data-testid="public-header">
      <span>{ownerName}</span>
      {extraAction}
    </header>
  ),
}))

function toolsData(activePageId = 'overview'): ToolsData {
  return {
    schemaVersion: 1,
    activePageId,
    pages: [
      {
        id: 'overview',
        title: '总览',
        hidden: [],
        layout: [
          { i: 'weather#1', x: 0, y: 0, w: 4, h: 4 },
          {
            i: 'group#1',
            x: 4,
            y: 0,
            w: 8,
            h: 4,
            children: ['cron#1', 'quote#1'],
            activeId: 'cron#1',
          },
        ],
      },
      {
        id: 'focus',
        title: '专注',
        hidden: [],
        layout: [{ i: 'countdown#1', x: 0, y: 0, w: 6, h: 5 }],
      },
    ],
    cards: {
      'weather#1': { type: 'weather', data: {} },
      'group#1': {
        type: 'group',
        name: '工作台',
        data: {},
      },
      'cron#1': { type: 'cron', data: {} },
      'quote#1': { type: 'quote', data: {} },
      'countdown#1': { type: 'countdown', data: {} },
    },
  }
}

function profile(tools = toolsData()): PublicProfile {
  return {
    displayName: '测试主人',
    slug: 'tester',
    updatedAt: 1,
    data: {
      settings: DEFAULT_SETTINGS,
      sites: SEED_SITES,
      engines: BUILTIN_ENGINES,
      board: emptyBoard(),
      tools,
    },
  }
}

beforeEach(() => {
  getPublicProfileMock.mockReset()
})

afterEach(() => {
  cleanup()
})

describe('公开工具页产品流程', () => {
  it('展示多页签、组合卡片与只读锁定', async () => {
    getPublicProfileMock.mockResolvedValue(profile())
    const user = userEvent.setup()

    render(<PublicPage slug="tester" view="tools" />)

    expect(await screen.findByText('只公开布局，卡片内容仅主人可见')).toBeInTheDocument()
    expect(screen.getByText('只读访问')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '总览' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '专注' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '天气' })).toBeInTheDocument()
    expect(screen.getAllByText('Cron 表达式')).toHaveLength(2)
    expect(screen.getAllByText('每日一言')).toHaveLength(1)
    expect(screen.getByText('组合卡片内容仅主人可见')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '卡片设置' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '全屏查看天气' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '专注' }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '倒数日 · 节假日' })).toBeInTheDocument()
    })
    expect(screen.queryByRole('heading', { name: '天气' })).not.toBeInTheDocument()
    expect(screen.getByText('卡片内容仅主人可见')).toBeInTheDocument()
  })

  it('activePageId 无效时回退到第一页而不是显示空页面', async () => {
    getPublicProfileMock.mockResolvedValue(profile(toolsData('missing-page')))

    render(<PublicPage slug="tester" view="tools" />)

    expect(await screen.findByRole('heading', { name: '天气' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '总览' })).toHaveClass('text-accent')
  })

  it('当前页没有卡片时展示明确空状态', async () => {
    const data = toolsData()
    data.pages = [{ id: 'empty', title: '空白页', layout: [], hidden: [] }]
    data.activePageId = 'empty'
    getPublicProfileMock.mockResolvedValue(profile(data))

    render(<PublicPage slug="tester" view="tools" />)

    expect(await screen.findByText('主人还没有在这个工具页添加卡片')).toBeInTheDocument()
  })

  it('资料返回前展示加载态，返回后切换到工具页', async () => {
    let resolveProfile: ((value: PublicProfile) => void) | undefined
    getPublicProfileMock.mockImplementation(
      () =>
        new Promise<PublicProfile>((resolve) => {
          resolveProfile = resolve
        }),
    )

    render(<PublicPage slug="tester" view="tools" />)

    expect(screen.getByText('加载主页')).toBeInTheDocument()
    resolveProfile?.(profile())

    expect(await screen.findByText('只公开布局，卡片内容仅主人可见')).toBeInTheDocument()
    expect(screen.queryByText('加载主页')).not.toBeInTheDocument()
  })
})
