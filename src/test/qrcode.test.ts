import { describe, expect, it } from 'vitest'
import {
  QR_IMAGE_MAX_BYTES,
  createQrDataUrl,
  decodeQrPixels,
  fitQrDecodeSize,
  isHttpUrl,
  qrImageFileError,
} from '@/lib/model/widgets/qrcode'

describe('二维码图片校验', () => {
  it('接受常见图片文件', () => {
    expect(qrImageFileError({ size: 1024, type: 'image/png' })).toBeNull()
    expect(qrImageFileError({ size: 2048, type: 'image/jpeg' })).toBeNull()
  })

  it('拒绝非图片和空文件', () => {
    expect(qrImageFileError({ size: 1024, type: 'text/plain' })).toBe('请选择图片文件')
    expect(qrImageFileError({ size: 0, type: 'image/png' })).toBe('图片文件无效')
  })

  it('拒绝超过 10 MB 的图片', () => {
    expect(qrImageFileError({ size: QR_IMAGE_MAX_BYTES + 1, type: 'image/png' })).toBe(
      '图片不能超过 10 MB',
    )
  })
})

describe('二维码解析尺寸', () => {
  it('小图保持原始尺寸', () => {
    expect(fitQrDecodeSize(800, 600)).toEqual({ width: 800, height: 600, scale: 1 })
  })

  it('大图按最长边缩放到 1600 并保持比例', () => {
    const fitted = fitQrDecodeSize(4000, 2000)
    expect(fitted).toEqual({ width: 1600, height: 800, scale: 0.4 })
  })

  it('无效尺寸返回空结果', () => {
    expect(fitQrDecodeSize(0, 100)).toEqual({ width: 0, height: 0, scale: 1 })
    expect(fitQrDecodeSize(Number.NaN, 100)).toEqual({ width: 0, height: 0, scale: 1 })
  })
})

describe('二维码链接判断', () => {
  it('识别 HTTP 和 HTTPS 链接', () => {
    expect(isHttpUrl('https://example.com')).toBe(true)
    expect(isHttpUrl(' http://example.com/path ')).toBe(true)
  })

  it('拒绝非网页协议和普通文本', () => {
    expect(isHttpUrl('javascript:alert(1)')).toBe(false)
    expect(isHttpUrl('ftp://example.com')).toBe(false)
    expect(isHttpUrl('这是一段文字')).toBe(false)
  })
})

describe('二维码像素解析', () => {
  it('纯白图片没有二维码时返回 null', () => {
    const width = 32
    const height = 32
    const pixels = new Uint8ClampedArray(width * height * 4).fill(255)
    expect(decodeQrPixels(pixels, width, height)).toBeNull()
  })

  it('尺寸无效时返回 null', () => {
    expect(decodeQrPixels(new Uint8ClampedArray(16), 0, 0)).toBeNull()
    expect(decodeQrPixels(new Uint8ClampedArray(4), 10, 10)).toBeNull()
  })
})

describe('二维码生成', () => {
  it('输出 PNG Data URL', async () => {
    const url = await createQrDataUrl('https://example.com', 'M', 128)
    expect(url.startsWith('data:image/png;base64,')).toBe(true)
    expect(url.length).toBeGreaterThan(100)
  })
})
