import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { LocalizedError } from '@/lib/i18n'
import { emptyToolsData } from '@/lib/model/tools/data'
import { PublicPage } from '@/features/public'
import type { PublicProfile } from '@/types'

const getPublicProfileMock = vi.hoisted(() => vi.fn())

vi.mock('@/lib/api/cloud', () => ({
  getPublicProfile: getPublicProfileMock,
}))

vi.mock('@/features/clock', () => ({
  Clock: () => <div data-testid="public-clock" />,
}))

vi.mock('@/features/search', () => ({
  SearchBar: () => <div data-testid="public-search" />,
}))

vi.mock('@/features/bookmarks', () => ({
  SiteNav: () => <div data-testid="public-bookmarks" />,
}))

vi.mock('@/features/header', () => ({
  Header: ({ ownerName }: { ownerName?: string }) => (
    <header data-testid="public-header">{ownerName}</header>
  ),
}))

const profile: PublicProfile = {
  displayName: '测试主人',
  slug: 'tester',
  updatedAt: 1,
  data: {
    settings: DEFAULT_SETTINGS,
    sites: SEED_SITES,
    engines: BUILTIN_ENGINES,
    tools: emptyToolsData(),
  },
}

function installDescriptionMeta() {
  const meta = document.createElement('meta')
  meta.name = 'description'
  meta.content = ''
  document.head.append(meta)
  return meta
}

beforeEach(() => {
  getPublicProfileMock.mockReset()
  document.title = '扉页 Flyleaf'
})

afterEach(() => {
  cleanup()
  document.head.querySelector('meta[name="description"]')?.remove()
})

describe('PublicPage 数据加载与视图', () => {
  it('无需 AccountProvider 即可渲染公开主页并更新页面元信息', async () => {
    const meta = installDescriptionMeta()
    getPublicProfileMock.mockResolvedValue(profile)

    render(<PublicPage slug="tester" />)

    expect(await screen.findByTestId('public-header')).toHaveTextContent('测试主人')
    expect(screen.getByTestId('background-layer')).toBeInTheDocument()
    expect(screen.getByTestId('public-search')).toBeInTheDocument()
    expect(document.title).toBe('测试主人 · 扉页 Flyleaf')
    expect(meta).toHaveAttribute(
      'content',
      '测试主人 的扉页主页：搜索、书签与每日信息起点。',
    )
  })

  it('工具视图展示只读布局空状态', async () => {
    getPublicProfileMock.mockResolvedValue(profile)

    render(<PublicPage slug="tester" view="tools" />)

    expect(await screen.findByText('只公开布局，卡片内容仅主人可见')).toBeInTheDocument()
    expect(screen.getByText('主人还没有在这个工具页添加卡片')).toBeInTheDocument()
  })

  it('加载失败时展示可返回扉页的错误状态', async () => {
    getPublicProfileMock.mockRejectedValue(new LocalizedError('主页未公开'))

    render(<PublicPage slug="tester" />)

    await waitFor(() => {
      expect(screen.getByText('这个主页暂时无法访问')).toBeInTheDocument()
    })
    expect(screen.getByText('主页未公开')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '回到扉页' })).toHaveAttribute('href', '/')
  })

  it('加载失败遇到未知异常时只展示本地兜底文案', async () => {
    getPublicProfileMock.mockRejectedValue(new Error('upstream profile failure'))

    render(<PublicPage slug="tester" />)

    await waitFor(() => {
      expect(screen.getByText('主页加载失败')).toBeInTheDocument()
    })
    expect(screen.queryByText('upstream profile failure')).not.toBeInTheDocument()
  })
})
