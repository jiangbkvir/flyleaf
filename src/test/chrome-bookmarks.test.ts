import { describe, expect, it } from 'vitest'
import { mergeChromeImport, parseChromeBookmarksHtml } from '@/lib/model/bookmarks/chrome-bookmarks'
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
