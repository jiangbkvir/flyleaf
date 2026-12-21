import { describe, expect, it } from 'vitest'
import {
  filterBookmarkImport,
  mergeChromeImport,
  parseBrowserBookmarkTree,
  parseChromeBookmarksHtml,
  type NavNode,
} from '@/lib/model/bookmarks/chrome-bookmarks'
import type { BookmarkCategory } from '@/types'

const singleBarHtml = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
  <DT><H3>书签栏</H3>
  <DL><p>
    <DT><H3>工作</H3>
    <DL><p>
      <DT><A HREF="https://example.com/work">Work</A>
      <DT><H3>开发</H3>
      <DL><p>
        <DT><H3>前端</H3>
        <DL><p>
          <DT><A HREF="https://example.com/frontend">Frontend</A>
        </DL><p>
      </DL><p>
      <DT><A HREF="chrome://settings">Settings</A>
      <DT><A HREF="javascript:void(0)">JS</A>
    </DL><p>
    <DT><H3>生活</H3>
    <DL><p>
      <DT><A HREF="https://example.com/life">Life</A>
      <DT><A HREF="https://example.com/work">Duplicate</A>
    </DL><p>
  </DL><p>
</DL><p>`

const multiFolderHtml = `<DL><p>
  <DT><H3>工作</H3>
  <DL><p>
    <DT><A HREF="https://example.com/a">A</A>
  </DL><p>
  <DT><H3>生活</H3>
  <DL><p>
    <DT><H3>购物</H3>
    <DL><p>
      <DT><A HREF="https://example.com/b">B</A>
    </DL><p>
  </DL><p>
</DL><p>`

describe('Chrome 书签 HTML 解析', () => {
  it('把单个“书签栏”拆成分类，并递归拍平深层目录', () => {
    const result = parseChromeBookmarksHtml(singleBarHtml)

    expect(result.topLevelFolders).toEqual(['工作', '生活'])
    expect(result.categories.map((category) => category.name)).toEqual(['工作', '生活'])
    expect(result.totalLinks).toBe(3)
    expect(result.skipped).toBe(3)

    const work = result.categories.find((category) => category.name === '工作')
    expect(work?.groups.map((group) => group.name)).toEqual([
      '默认分组',
      '开发 / 前端',
    ])
    expect(work?.groups[1].links[0].url).toBe('https://example.com/frontend')
  })

  it('多个顶层文件夹直接作为分类，直属链接进入默认分组', () => {
    const result = parseChromeBookmarksHtml(multiFolderHtml)

    expect(result.topLevelFolders).toEqual(['工作', '生活'])
    expect(result.categories[0].groups.map((group) => group.name)).toEqual(['默认分组'])
    expect(result.categories[1].groups.map((group) => group.name)).toEqual(['购物'])
    expect(result.totalLinks).toBe(2)
  })

  it('生成确定性 ID，重复解析结果一致', () => {
    const first = parseChromeBookmarksHtml(multiFolderHtml)
    const second = parseChromeBookmarksHtml(multiFolderHtml)

    expect(second.categories).toEqual(first.categories)
  })

  it('没有有效书签时返回空结果', () => {
    const result = parseChromeBookmarksHtml(`<DL><p>
      <DT><A HREF="chrome://settings">Settings</A>
      <DT><A HREF="javascript:void(0)">JS</A>
    </DL><p>`)

    expect(result.categories).toEqual([])
    expect(result.totalLinks).toBe(0)
    expect(result.skipped).toBe(2)
  })
})

describe('Chrome 书签合并导入', () => {
  it('同名分类合并，重复 URL 跳过，新分类追加', () => {
    const current: BookmarkCategory[] = [
      {
        id: 'cat-existing',
        name: '工作',
        order: 0,
        visible: true,
        groups: [
          {
            id: 'group-work',
            name: '工作',
            order: 0,
            visible: true,
            links: [
              {
                id: 'link-work',
                title: '已有工作',
                url: 'https://example.com/work',
                order: 0,
                visible: true,
              },
            ],
          },
        ],
      },
    ]
    const incoming = parseChromeBookmarksHtml(singleBarHtml).categories

    const result = mergeChromeImport(current, incoming)

    expect(result.addedCategories).toBe(1)
    expect(result.mergedCategories).toBe(1)
    expect(result.addedLinks).toBe(2)
    expect(result.skippedLinks).toBe(1)
    expect(result.categories.map((category) => category.name)).toEqual(['工作', '生活'])
    const work = result.categories[0]
    expect(work.groups.flatMap((group) => group.links).map((link) => link.url)).toEqual([
      'https://example.com/work',
      'https://example.com/frontend',
    ])
  })
})

describe('浏览器书签树解析', () => {
  function browserTree(): Array<{ title: string; children: NavNode[] }> {
    return [
      {
        title: '书签栏',
        children: [
          {
            type: 'folder',
            title: '工作',
            children: [
              {
                type: 'link',
                title: 'Work',
                href: 'https://example.com/work',
              },
              {
                type: 'folder',
                title: '前端',
                children: [
                  {
                    type: 'link',
                    title: '',
                    href: 'https://www.frontend.example.com/docs',
                  },
                ],
              },
            ],
          },
          { type: 'folder', title: '空目录', children: [] },
          {
            type: 'link',
            title: '直属链接',
            href: 'http://example.com/direct',
          },
          {
            type: 'link',
            title: '重复链接',
            href: 'https://example.com/work',
          },
          {
            type: 'link',
            title: '脚本链接',
            href: 'javascript:void(0)',
          },
        ],
      },
      {
        title: '其他书签',
        children: [
          { type: 'link', title: 'about', href: 'about:blank' },
          { type: 'link', title: 'chrome', href: 'chrome://settings' },
          { type: 'link', title: 'data', href: 'data:text/html,hi' },
          { type: 'link', title: 'file', href: 'file:///tmp/demo.html' },
          {
            type: 'link',
            title: 'Other',
            href: 'https://other.example.com/path',
          },
        ],
      },
    ]
  }

  it('把多级文件夹拍平为分组，过滤非法协议、重复 URL 与空目录', () => {
    const result = parseBrowserBookmarkTree(browserTree())

    expect(result.topLevelFolders).toEqual(['书签栏', '其他书签'])
    expect(result.categories.map((category) => category.name)).toEqual([
      '书签栏',
      '其他书签',
    ])
    expect(result.totalLinks).toBe(4)
    expect(result.skipped).toBe(6)

    const bar = result.categories[0]
    expect(bar.groups.map((group) => group.name)).toEqual([
      '默认分组',
      '工作 / 前端',
    ])
    expect(
      bar.groups.flatMap((group) => group.links).map((link) => link.url),
    ).toEqual([
      'http://example.com/direct',
      'https://example.com/work',
      'https://www.frontend.example.com/docs',
    ])
    expect(bar.groups[1].links[0].title).toBe('frontend.example.com')

    expect(result.categories[1].groups[0].links[0].url).toBe(
      'https://other.example.com/path',
    )
  })

  it('同名分类与同名分组自动追加序号，保持确定 ID', () => {
    const source: Array<{ title: string; children: NavNode[] }> = [
      {
        title: '工具',
        children: [
          {
            type: 'folder',
            title: '常用',
            children: [
              { type: 'link', title: 'A', href: 'https://a.example.com' },
            ],
          },
          {
            type: 'folder',
            title: '常用',
            children: [
              { type: 'link', title: 'B', href: 'https://b.example.com' },
            ],
          },
        ],
      },
      {
        title: '工具',
        children: [
          { type: 'link', title: 'C', href: 'https://c.example.com' },
        ],
      },
    ]

    const first = parseBrowserBookmarkTree(source)
    const second = parseBrowserBookmarkTree(source)

    expect(first.topLevelFolders).toEqual(['工具', '工具 2'])
    expect(first.categories[0].groups.map((group) => group.name)).toEqual([
      '常用',
      '常用 2',
    ])
    expect(second.categories).toEqual(first.categories)
  })
})

describe('书签导入勾选过滤', () => {
  const categories: BookmarkCategory[] = [
    {
      id: 'cat-a',
      name: '工作',
      order: 4,
      visible: true,
      groups: [
        {
          id: 'group-a1',
          name: '协作',
          order: 8,
          visible: true,
          links: [
            {
              id: 'link-a1',
              title: 'A1',
              url: 'https://a1.example.com',
              order: 3,
              visible: true,
            },
            {
              id: 'link-a2',
              title: 'A2',
              url: 'https://a2.example.com',
              order: 5,
              visible: true,
            },
          ],
        },
        {
          id: 'group-a2',
          name: '资料',
          order: 9,
          visible: true,
          links: [
            {
              id: 'link-a3',
              title: 'A3',
              url: 'https://a3.example.com',
              order: 0,
              visible: true,
            },
          ],
        },
      ],
    },
    {
      id: 'cat-b',
      name: '生活',
      order: 7,
      visible: true,
      groups: [
        {
          id: 'group-b1',
          name: '常用',
          order: 2,
          visible: true,
          links: [
            {
              id: 'link-b1',
              title: 'B1',
              url: 'https://b1.example.com',
              order: 0,
              visible: true,
            },
          ],
        },
      ],
    },
  ]

  it('只保留勾选链接，并移除空分组、空分类与修正排序', () => {
    const filtered = filterBookmarkImport(
      categories,
      new Set(['link-a2', 'link-b1']),
    )

    expect(filtered.map((category) => category.id)).toEqual([
      'cat-a',
      'cat-b',
    ])
    expect(filtered.map((category) => category.order)).toEqual([0, 1])
    expect(filtered[0].groups.map((group) => group.id)).toEqual(['group-a1'])
    expect(filtered[0].groups[0].links.map((link) => link.id)).toEqual([
      'link-a2',
    ])
    expect(filtered[0].groups[0].links[0].order).toBe(0)
    expect(filtered[1].groups[0].links[0].id).toBe('link-b1')
    expect(categories[0].groups).toHaveLength(2)
    expect(categories[0].groups[0].links).toHaveLength(2)
  })

  it('全选保留全部链接，空选择返回空数组', () => {
    const allIds = new Set(
      categories.flatMap((category) =>
        category.groups.flatMap((group) =>
          group.links.map((link) => link.id),
        ),
      ),
    )

    const all = filterBookmarkImport(categories, allIds)
    expect(
      all.flatMap((category) =>
        category.groups.flatMap((group) =>
          group.links.map((link) => link.id),
        ),
      ),
    ).toEqual(['link-a1', 'link-a2', 'link-a3', 'link-b1'])

    expect(filterBookmarkImport(categories, new Set())).toEqual([])
  })
})
