import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SiteData } from '@/types'

const appState = vi.hoisted(() => ({
  value: {} as Record<string, unknown>,
}))

const toastMocks = vi.hoisted(() => ({
  error: vi.fn(),
  success: vi.fn(),
}))

vi.mock('@/store/app-store', () => ({
  useApp: () => appState.value,
}))
vi.mock('sonner', () => ({ toast: toastMocks }))

import { SiteSettings } from '../features/settings/SiteSettings'

const sites: SiteData = {
  schemaVersion: 1,
  categories: [
    {
      id: 'daily',
      name: '日常',
      order: 0,
      visible: true,
      groups: [
        {
          id: 'daily-group',
          name: '常用',
          order: 0,
          visible: true,
          links: [
            {
              id: 'daily-link',
              title: '日常网址',
              url: 'https://daily.example.com',
              order: 0,
              visible: true,
            },
          ],
        },
      ],
    },
    {
      id: 'work',
      name: '工作',
      order: 1,
      visible: true,
      groups: [
        {
          id: 'work-group',
          name: '协作',
          order: 0,
          visible: true,
          links: [
            {
              id: 'work-link',
              title: '工作网址',
              url: 'https://work.example.com',
              order: 0,
              visible: true,
            },
          ],
        },
      ],
    },
  ],
}

beforeEach(() => {
  vi.clearAllMocks()
  appState.value = {
    sites,
    addCategory: vi.fn(),
    renameCategory: vi.fn(),
    deleteCategory: vi.fn(),
    toggleCategory: vi.fn(),
    moveCategory: vi.fn(),
    restoreDefaultCategories: vi.fn(),
    addLink: vi.fn(),
    updateLink: vi.fn(),
    deleteLink: vi.fn(),
    toggleLink: vi.fn(),
    moveLink: vi.fn(),
  }
})

afterEach(() => {
  cleanup()
})

describe('网站设置', () => {
  it('显示分类和链接，支持切换分类并保留新建入口', () => {
    render(<SiteSettings />)

    expect(screen.getByRole('button', { name: '日常1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '工作1' })).toBeInTheDocument()
    expect(screen.getByText('日常网址')).toBeInTheDocument()
    expect(screen.queryByText('工作网址')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '工作1' }))

    expect(screen.getByText('工作网址')).toBeInTheDocument()
    expect(screen.queryByText('日常网址')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '新建分类' })).toBeInTheDocument()
  })
})
