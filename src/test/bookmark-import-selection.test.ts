import { describe, expect, it } from 'vitest'
import {
  allBookmarkImportLinkIds,
  applyBookmarkSelection,
  bookmarkSelectionState,
  categoryBookmarkLinkIds,
  countSelectedBookmarkLinks,
  groupBookmarkLinkIds,
} from '@/lib/model/bookmarks/bookmark-import-selection'
import type { BookmarkCategory } from '@/types'

const categories: BookmarkCategory[] = [
  {
    id: 'work',
    name: '工作',
    order: 0,
    visible: true,
    groups: [
      {
        id: 'work-main',
        name: '协作',
        order: 0,
        visible: true,
        links: [
          {
            id: 'link-1',
            title: '一',
            url: 'https://one.example.com',
            order: 0,
            visible: true,
          },
          {
            id: 'link-2',
            title: '二',
            url: 'https://two.example.com',
            order: 1,
            visible: true,
          },
        ],
      },
    ],
  },
  {
    id: 'life',
    name: '生活',
    order: 1,
    visible: true,
    groups: [
      {
        id: 'life-main',
        name: '常去',
        order: 0,
        visible: true,
        links: [
          {
            id: 'link-3',
            title: '三',
            url: 'https://three.example.com',
            order: 0,
            visible: true,
          },
        ],
      },
    ],
  },
]

describe('书签导入勾选状态', () => {
  it('收集分组、分类与全部链接 ID', () => {
    expect(groupBookmarkLinkIds(categories[0].groups[0])).toEqual([
      'link-1',
      'link-2',
    ])
    expect(categoryBookmarkLinkIds(categories[0])).toEqual([
      'link-1',
      'link-2',
    ])
    expect([...allBookmarkImportLinkIds(categories)]).toEqual([
      'link-1',
      'link-2',
      'link-3',
    ])
  })

  it('区分未选、全选与半选态', () => {
    expect(bookmarkSelectionState(['link-1', 'link-2'], new Set())).toEqual({
      checked: false,
      indeterminate: false,
    })
    expect(
      bookmarkSelectionState(
        ['link-1', 'link-2'],
        new Set(['link-1']),
      ),
    ).toEqual({
      checked: false,
      indeterminate: true,
    })
    expect(
      bookmarkSelectionState(
        ['link-1', 'link-2'],
        new Set(['link-1', 'link-2']),
      ),
    ).toEqual({
      checked: true,
      indeterminate: false,
    })
    expect(bookmarkSelectionState([], new Set())).toEqual({
      checked: false,
      indeterminate: false,
    })
  })

  it('按当前分类统计已选数量，忽略外部 ID', () => {
    const selected = new Set(['link-1', 'link-3', 'unknown'])

    expect(countSelectedBookmarkLinks(categories, selected)).toBe(2)
  })

  it('勾选与取消返回新集合，不修改原集合', () => {
    const current = new Set(['link-1'])

    const added = applyBookmarkSelection(
      current,
      ['link-2', 'link-3'],
      true,
    )
    expect([...added]).toEqual(['link-1', 'link-2', 'link-3'])
    expect([...current]).toEqual(['link-1'])

    const removed = applyBookmarkSelection(
      added,
      ['link-1', 'link-3'],
      false,
    )
    expect([...removed]).toEqual(['link-2'])
    expect([...added]).toEqual(['link-1', 'link-2', 'link-3'])
  })
})
