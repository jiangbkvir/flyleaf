import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearCloudMediaCache,
  clearLegacyCloudMediaCache,
  getCloudMediaCache,
  getMedia,
  listMediaIds,
  resolveCustomMediaBlob,
  resolveWallpaperUrl,
  saveCloudMediaCache,
  saveMedia,
  type MediaRecord,
} from '@/lib/storage/media-store'

const databases = vi.hoisted(() => new Map<string, Map<string, unknown>>())

vi.mock('idb-keyval', () => ({
  createStore: (database: string, store: string) => `${database}/${store}`,
  get: async (key: string, store: string) => databases.get(store)?.get(key),
  set: async (key: string, value: unknown, store: string) => {
    if (!databases.has(store)) databases.set(store, new Map())
    databases.get(store)?.set(key, value)
  },
  del: async (key: string, store: string) => databases.get(store)?.delete(key),
  keys: async (store: string) => [...(databases.get(store)?.keys() ?? [])],
}))
vi.mock('@/lib/platform/runtime', () => ({
  IS_EXTENSION_BUILD: true,
  STATIC_MODE: false,
}))
vi.mock('@/lib/platform/extension', () => ({
  getExtensionAccessToken: async () => 'bearer-token',
}))

function record(id: string, name = `${id}.png`): MediaRecord {
  return { id, name, type: 'image/png', size: 3, blob: new Blob(['png']), createdAt: 1 }
}

describe('扩展私有媒体缓存', () => {
  beforeEach(() => {
    databases.clear()
    vi.stubGlobal('fetch', vi.fn())
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = vi.fn(() => `blob:${crypto.randomUUID()}`)
      static revokeObjectURL = vi.fn()
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('相同媒体 ID 在不同账户中分别保存和读取', async () => {
    await saveCloudMediaCache('alice', record('shared', 'alice.png'))
    await saveCloudMediaCache('bob', record('shared', 'bob.png'))

    expect((await getCloudMediaCache('alice', 'shared'))?.name).toBe('alice.png')
    expect((await getCloudMediaCache('bob', 'shared'))?.name).toBe('bob.png')
    expect(await getMedia('shared')).toBeNull()
    expect(await listMediaIds()).toEqual([])
  })

  it('读取 favicon 媒体时直接返回 Blob，不创建临时对象 URL', async () => {
    await saveMedia(record('icon-local'))
    const localBlob = await resolveCustomMediaBlob('icon-local')
    expect(localBlob?.size).toBe(3)
    expect(fetch).not.toHaveBeenCalled()

    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'image/png' }),
      blob: async () => new Blob(['icon'], { type: 'image/png' }),
    } as Response)
    const cloudBlob = await resolveCustomMediaBlob('icon-remote', 'alice')

    expect(cloudBlob?.size).toBe(4)
    expect((await getCloudMediaCache('alice', 'icon-remote'))?.blob.size).toBe(4)
    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  it('清理一个账户不会删除另一账户或用户主动上传的本地文件', async () => {
    await saveCloudMediaCache('alice', record('shared'))
    await saveCloudMediaCache('bob', record('shared'))
    await saveMedia(record('local'))
    await clearCloudMediaCache('alice')

    expect(await getCloudMediaCache('alice', 'shared')).toBeNull()
    expect(await getCloudMediaCache('bob', 'shared')).not.toBeNull()
    expect(await getMedia('local')).not.toBeNull()
  })

  it('清理后撤销私有对象 URL，不会返回已经清理的账户缓存', async () => {
    await saveCloudMediaCache('alice', record('private'))
    const wallpaper = { kind: 'custom-image' as const, id: 'custom:private' }
    const url = await resolveWallpaperUrl(wallpaper, 'alice')
    expect(url).toMatch(/^blob:/)

    await clearCloudMediaCache('alice')
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(url)
    expect(await getCloudMediaCache('alice', 'private')).toBeNull()
  })

  it('旧版未绑定账户的云端下载缓存不能读取，并会被删除', async () => {
    await saveMedia(record('legacy', 'cloud-legacy.png'))
    await saveMedia(record('local'))
    expect(await getMedia('legacy')).toBeNull()

    await saveMedia(record('other', 'cloud-other.png'))
    await clearLegacyCloudMediaCache()
    expect(await listMediaIds()).toEqual(['local'])
  })

  it('退出或切换账户前发起的下载不会在清理之后重新写回缓存', async () => {
    let finishDownload: (response: Response) => void = () => undefined
    vi.mocked(fetch).mockReturnValue(new Promise((resolve) => {
      finishDownload = resolve
    }))
    const loading = resolveWallpaperUrl(
      { kind: 'custom-image', id: 'custom:pending' },
      'alice',
    )
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())
    await clearCloudMediaCache('alice')
    finishDownload({
      ok: true,
      headers: new Headers({ 'content-type': 'image/png' }),
      blob: async () => new Blob(['png']),
    } as Response)

    expect(await loading).toBeNull()
    expect(await getCloudMediaCache('alice', 'pending')).toBeNull()
  })
})
