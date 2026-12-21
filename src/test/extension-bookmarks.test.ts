import { afterEach, describe, expect, it, vi } from 'vitest'

const translate = (key: string) => key

async function loadReadBrowserBookmarks(extensionBuild: boolean) {
  vi.resetModules()
  vi.doMock('@/lib/platform/runtime', () => ({
    IS_EXTENSION_BUILD: extensionBuild,
  }))
  const module = await import('@/lib/platform/extension-bookmarks')
  return module.readBrowserBookmarks
}

afterEach(() => {
  vi.doUnmock('@/lib/platform/runtime')
  vi.unstubAllGlobals()
})

describe('扩展浏览器书签桥接', () => {
  it('网站版即使存在 chrome 对象也不可用', async () => {
    const request = vi.fn()
    const getTree = vi.fn()
    vi.stubGlobal('chrome', {
      permissions: { request },
      bookmarks: { getTree },
    })
    const readBrowserBookmarks = await loadReadBrowserBookmarks(false)

    await expect(readBrowserBookmarks(translate)).rejects.toMatchObject({
      name: 'LocalizedError',
      message: 'settingsData.bookmarkExtensionUnavailable',
    })
    expect(request).not.toHaveBeenCalled()
    expect(getTree).not.toHaveBeenCalled()
  })

  it('扩展缺少权限请求接口时返回本地化错误', async () => {
    vi.stubGlobal('chrome', { bookmarks: { getTree: vi.fn() } })
    const readBrowserBookmarks = await loadReadBrowserBookmarks(true)

    await expect(readBrowserBookmarks(translate)).rejects.toMatchObject({
      name: 'LocalizedError',
      message: 'settingsData.bookmarkExtensionUnavailable',
    })
  })

  it('先请求可选 bookmarks 权限，授权成功后才读取书签树', async () => {
    const order: string[] = []
    let treeReadDuringRequest = false
    const request = vi.fn(async () => {
      order.push('request')
      treeReadDuringRequest = order.includes('getTree')
      return true
    })
    const getTree = vi.fn(async () => {
      order.push('getTree')
      return [
        {
          id: '0',
          title: '',
          children: [
            {
              id: '1',
              title: 'Bookmarks bar',
              children: [
                { id: '10', title: 'Docs', url: 'https://docs.example.com' },
              ],
            },
          ],
        },
      ]
    })
    vi.stubGlobal('chrome', {
      permissions: { request },
      bookmarks: { getTree },
    })
    const readBrowserBookmarks = await loadReadBrowserBookmarks(true)

    const result = await readBrowserBookmarks(translate)

    expect(request).toHaveBeenCalledWith({ permissions: ['bookmarks'] })
    expect(treeReadDuringRequest).toBe(false)
    expect(order).toEqual(['request', 'getTree'])
    expect(result).toEqual([
      {
        title: 'Bookmarks bar',
        children: [
          { type: 'link', title: 'Docs', href: 'https://docs.example.com' },
        ],
      },
    ])
  })

  it('拒绝权限时不读取书签树', async () => {
    const getTree = vi.fn()
    const request = vi.fn(async () => false)
    vi.stubGlobal('chrome', {
      permissions: { request },
      bookmarks: { getTree },
    })
    const readBrowserBookmarks = await loadReadBrowserBookmarks(true)

    await expect(readBrowserBookmarks(translate)).rejects.toMatchObject({
      name: 'LocalizedError',
      message: 'settingsData.bookmarkPermissionDenied',
    })
    expect(request).toHaveBeenCalledWith({ permissions: ['bookmarks'] })
    expect(getTree).not.toHaveBeenCalled()
  })

  it('权限请求抛错或书签读取抛错时返回读取失败', async () => {
    vi.stubGlobal('chrome', {
      permissions: {
        request: vi.fn(async () => {
          throw new Error('permission failed')
        }),
      },
      bookmarks: { getTree: vi.fn() },
    })
    const first = await loadReadBrowserBookmarks(true)
    await expect(first(translate)).rejects.toMatchObject({
      name: 'LocalizedError',
      message: 'settingsData.bookmarkReadFailed',
    })

    const getTree = vi.fn(async () => {
      throw new Error('read failed')
    })
    vi.stubGlobal('chrome', {
      permissions: { request: vi.fn(async () => true) },
      bookmarks: { getTree },
    })
    const second = await loadReadBrowserBookmarks(true)
    await expect(second(translate)).rejects.toMatchObject({
      name: 'LocalizedError',
      message: 'settingsData.bookmarkReadFailed',
    })
    expect(getTree).toHaveBeenCalledTimes(1)
  })

  it('授权后缺少 bookmarks API 时返回扩展不可用', async () => {
    vi.stubGlobal('chrome', {
      permissions: { request: vi.fn(async () => true) },
    })
    const readBrowserBookmarks = await loadReadBrowserBookmarks(true)

    await expect(readBrowserBookmarks(translate)).rejects.toMatchObject({
      name: 'LocalizedError',
      message: 'settingsData.bookmarkExtensionUnavailable',
    })
  })

  it('只保留书签栏和其他书签，跳过移动书签与其他根目录', async () => {
    const getTree = vi.fn(async () => [
      {
        id: '0',
        title: '',
        children: [
          {
            id: '1',
            title: 'Bookmarks bar',
            children: [
              {
                id: '10',
                title: '工作',
                children: [
                  {
                    id: '100',
                    title: 'Docs',
                    url: 'https://docs.example.com',
                  },
                ],
              },
            ],
          },
          {
            id: '2',
            title: 'Other bookmarks',
            children: [
              { id: '20', title: 'Other', url: 'https://other.example.com' },
            ],
          },
          {
            id: '3',
            title: 'Mobile bookmarks',
            children: [
              {
                id: '30',
                title: 'Mobile',
                url: 'https://mobile.example.com',
              },
            ],
          },
          {
            id: '9',
            title: '自定义目录',
            children: [
              {
                id: '90',
                title: 'Skip',
                url: 'https://skip.example.com',
              },
            ],
          },
        ],
      },
    ])
    vi.stubGlobal('chrome', {
      permissions: { request: vi.fn(async () => true) },
      bookmarks: { getTree },
    })
    const readBrowserBookmarks = await loadReadBrowserBookmarks(true)

    const result = await readBrowserBookmarks(translate)

    expect(result.map((root) => root.title)).toEqual([
      'Bookmarks bar',
      'Other bookmarks',
    ])
    expect(result[0].children).toEqual([
      {
        type: 'folder',
        title: '工作',
        children: [
          { type: 'link', title: 'Docs', href: 'https://docs.example.com' },
        ],
      },
    ])
    expect(result[1].children).toEqual([
      { type: 'link', title: 'Other', href: 'https://other.example.com' },
    ])
  })

  it('按四语标题识别没有标准 ID 的书签栏和其他书签', async () => {
    const getTree = vi.fn(async () => [
      {
        id: 'bar',
        title: '书签栏',
        children: [
          { id: 'a', title: 'A', url: 'https://a.example.com' },
        ],
      },
      {
        id: 'other',
        title: '其他书签',
        children: [
          { id: 'b', title: 'B', url: 'https://b.example.com' },
        ],
      },
      {
        id: 'mobile',
        title: '移动书签',
        children: [
          { id: 'c', title: 'C', url: 'https://c.example.com' },
        ],
      },
    ])
    vi.stubGlobal('chrome', {
      permissions: { request: vi.fn(async () => true) },
      bookmarks: { getTree },
    })
    const readBrowserBookmarks = await loadReadBrowserBookmarks(true)

    const result = await readBrowserBookmarks(translate)

    expect(result.map((root) => root.title)).toEqual(['书签栏', '其他书签'])
  })
})
