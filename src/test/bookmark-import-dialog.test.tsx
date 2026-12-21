import { useState } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ChromeImportDialog } from '../features/settings/general/ChromeImportDialog'
import { allBookmarkImportLinkIds } from '@/lib/model/bookmarks/bookmark-import-selection'
import type { BookmarkCategoryImport } from '../features/settings/hooks/use-data-management'

const PENDING: BookmarkCategoryImport = {
  totalLinks: 3,
  topLevelFolders: ['工作', '阅读'],
  categories: [
    {
      id: 'work',
      name: '工作',
      order: 0,
      visible: true,
      groups: [
        {
          id: 'work-docs',
          name: '文档',
          order: 0,
          visible: true,
          links: [
            {
              id: 'work-a',
              title: '工作表',
              url: 'https://sheet.example.com/',
              order: 0,
              visible: true,
            },
            {
              id: 'work-b',
              title: '代码库',
              url: 'https://code.example.com/',
              order: 1,
              visible: true,
            },
          ],
        },
      ],
    },
    {
      id: 'read',
      name: '阅读',
      order: 1,
      visible: true,
      groups: [
        {
          id: 'read-news',
          name: '资讯',
          order: 0,
          visible: true,
          links: [
            {
              id: 'read-a',
              title: '每日新闻',
              url: 'https://news.example.com/',
              order: 0,
              visible: true,
            },
          ],
        },
      ],
    },
  ],
}

function ImportHarness({
  onImport = vi.fn(),
  onDownload = vi.fn(),
  onCancel = vi.fn(),
}: {
  onImport?: () => void
  onDownload?: () => void
  onCancel?: () => void
}) {
  const [pending, setPending] = useState<BookmarkCategoryImport | null>(PENDING)
  const [selectedIds, setSelectedIds] = useState(
    () => allBookmarkImportLinkIds(PENDING.categories),
  )

  return (
    <ChromeImportDialog
      pending={pending}
      selectedIds={selectedIds}
      onSelectionChange={setSelectedIds}
      onOpenChange={(open) => {
        if (!open) {
          onCancel()
          setPending(null)
        }
      }}
      onImport={onImport}
      onDownloadJson={onDownload}
    />
  )
}

afterEach(() => {
  cleanup()
})

describe('书签合并预览弹窗', () => {
  it('默认全部勾选并显示分类、分组和网址数量', () => {
    render(<ImportHarness />)

    expect(screen.getByRole('dialog', { name: '选择要导入的书签' })).toBeInTheDocument()
    expect(screen.getByText('已读取 2 个分类、3 个网址。只导入勾选的项目，同名分类会合并，重复网址会跳过。')).toBeInTheDocument()
    expect(screen.getByText('已选 3 项')).toBeInTheDocument()
    expect(screen.getByLabelText('选择分类 工作')).toBeChecked()
    expect(screen.getByLabelText('选择分组 文档')).toBeChecked()
    expect(screen.getByLabelText('选择书签 工作表')).toBeChecked()
  })

  it('取消单条书签后显示分组与分类半选态', async () => {
    const interaction = userEvent.setup()
    render(<ImportHarness />)

    await interaction.click(screen.getByLabelText('选择书签 工作表'))

    const category = screen.getByLabelText('选择分类 工作') as HTMLInputElement
    const group = screen.getByLabelText('选择分组 文档') as HTMLInputElement
    expect(category.checked).toBe(false)
    expect(category.indeterminate).toBe(true)
    expect(group.checked).toBe(false)
    expect(group.indeterminate).toBe(true)
    expect(screen.getByText('已选 2 项')).toBeInTheDocument()
  })

  it('支持全不选、按分类重新勾选，并在空选择时禁用导入和下载', async () => {
    const interaction = userEvent.setup()
    const onImport = vi.fn()
    const onDownload = vi.fn()
    render(
      <ImportHarness onImport={onImport} onDownload={onDownload} />,
    )

    await interaction.click(screen.getByRole('button', { name: '全不选' }))

    expect(screen.getByText('请至少选择一个书签')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '合并导入（推荐）' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '下载解析后的 JSON' })).toBeDisabled()

    await interaction.click(screen.getByLabelText('选择分类 工作'))
    expect(screen.getByText('已选 2 项')).toBeInTheDocument()
    await interaction.click(
      screen.getByRole('button', { name: '合并导入（推荐）' }),
    )
    expect(onImport).toHaveBeenCalledTimes(1)
    expect(onDownload).not.toHaveBeenCalled()
  })

  it('支持折叠分类和分组，并且取消不会触发导入', async () => {
    const interaction = userEvent.setup()
    const onImport = vi.fn()
    const onCancel = vi.fn()
    render(
      <ImportHarness onImport={onImport} onCancel={onCancel} />,
    )

    const category = screen
      .getByLabelText('选择分类 工作')
      .closest('section') as HTMLElement
    const group = screen
      .getByLabelText('选择分组 文档')
      .closest('.rounded-lg') as HTMLElement

    await interaction.click(
      within(group).getByRole('button', { name: '收起文件夹' }),
    )
    expect(screen.queryByLabelText('选择书签 工作表')).not.toBeInTheDocument()
    await interaction.click(
      within(group).getByRole('button', { name: '展开文件夹' }),
    )
    expect(screen.getByLabelText('选择书签 工作表')).toBeInTheDocument()

    const categoryRow = screen.getByLabelText('选择分类 工作')
      .parentElement as HTMLElement
    await interaction.click(
      within(categoryRow).getByRole('button', { name: '收起文件夹' }),
    )
    expect(
      within(category).queryByLabelText('选择分组 文档'),
    ).not.toBeInTheDocument()

    await interaction.click(screen.getByRole('button', { name: '取消' }))

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onImport).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
