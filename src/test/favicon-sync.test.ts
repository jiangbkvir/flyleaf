import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { FaviconImageError, collectFaviconMediaIds, faviconMediaId, normalizeFaviconFile } from '@/lib/model/favicon/favicon-media'
import { customMediaIds, stripTransientUrls } from '@/lib/model/share/share'
import { settingsSchema } from '@/lib/storage/schema'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { emptyBoard } from '@/lib/model/board/board'
import { emptyToolsData } from '@/lib/model/tools/data'
import { restoreDefaultFavicon, upsertFaviconLink } from '@/lib/platform/favicon'

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])

function settingsWithFavicon(mediaId?: string) {
  return {
    ...DEFAULT_SETTINGS,
    appearance: {
      ...DEFAULT_SETTINGS.appearance,
      favicon: mediaId ? { mediaId } : {},
    },
  }
}

beforeEach(() => {
  document.head.innerHTML = '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />'
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.head.innerHTML = ''
})

describe('自定义 favicon 数据契约', () => {
  it('旧配置与合法自定义媒体 ID 均可通过 schema', () => {
    const legacy = { ...DEFAULT_SETTINGS, appearance: { ...DEFAULT_SETTINGS.appearance } }
    delete legacy.appearance.favicon
    expect(settingsSchema.safeParse(legacy).success).toBe(true)
    expect(faviconMediaId(legacy)).toBeNull()
    expect(settingsSchema.safeParse(settingsWithFavicon('media_123')).success).toBe(true)
    expect(settingsSchema.safeParse(settingsWithFavicon('../secret')).success).toBe(false)
  })

  it('账户同步会收集并保留 favicon 媒体引用', () => {
    const settings = settingsWithFavicon('icon_1')
    expect(customMediaIds(settings)).toContain('icon_1')
    expect(collectFaviconMediaIds(settings)).toEqual(['icon_1'])
    const stripped = stripTransientUrls({
      settings,
      sites: SEED_SITES,
      engines: BUILTIN_ENGINES,
      board: emptyBoard(),
      tools: emptyToolsData(),
    })
    expect(stripped.settings.appearance.favicon).toEqual({ mediaId: 'icon_1' })
  })
})

describe('favicon 图片规范化', () => {
  it('将合法图片裁剪为 128×128 PNG', async () => {
    const originalCreateElement = document.createElement.bind(document)
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({
        drawImage: vi.fn(),
      })),
      toBlob: vi.fn((callback: (blob: Blob) => void) => callback(new Blob([PNG_BYTES], { type: 'image/png' }))),
    }
    vi.stubGlobal('Image', class {
      naturalWidth = 512
      naturalHeight = 256
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_value: string) {
        queueMicrotask(() => this.onload?.())
      }
    })
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = vi.fn(() => 'blob:source')
      static revokeObjectURL = vi.fn()
    })
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) =>
      tag === 'canvas' ? (canvas as unknown as HTMLCanvasElement) : originalCreateElement(tag),
    )

    const file = new File([PNG_BYTES], 'avatar.png', { type: 'image/png' })
    const record = await normalizeFaviconFile(file)

    expect(canvas.width).toBe(128)
    expect(canvas.height).toBe(128)
    expect(record.type).toBe('image/png')
    expect(record.name).toBe('favicon.png')
    expect(record.blob.size).toBe(PNG_BYTES.length)
  })

  it('拒绝不支持的格式、超大文件与损坏图片', async () => {
    await expect(
      normalizeFaviconFile(new File(['x'], 'icon.ico', { type: 'image/x-icon' })),
    ).rejects.toBeInstanceOf(FaviconImageError)

    const huge = new File([PNG_BYTES], 'huge.png', { type: 'image/png' })
    Object.defineProperty(huge, 'size', { value: 11 * 1024 * 1024 })
    await expect(normalizeFaviconFile(huge)).rejects.toBeInstanceOf(FaviconImageError)

    await expect(
      normalizeFaviconFile(new File([new Uint8Array([1, 2, 3])], 'bad.png', { type: 'image/png' })),
    ).rejects.toBeInstanceOf(FaviconImageError)
  })
})

describe('标签页图标 DOM 应用', () => {
  it('替换为自定义图标并恢复默认图标', () => {
    upsertFaviconLink('data:image/png;base64,AAAA')
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    expect(link?.href).toBe('data:image/png;base64,AAAA')
    expect(link?.type).toBe('image/png')

    restoreDefaultFavicon()
    expect(document.querySelectorAll('link[rel="icon"]')).toHaveLength(1)
    expect(document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.getAttribute('href')).toBe('/favicon.svg')
    expect(document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.type).toBe('image/svg+xml')
  })
})
