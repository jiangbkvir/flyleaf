import jsQR from 'jsqr'
import * as QRCode from 'qrcode'

export const QR_IMAGE_MAX_BYTES = 10 * 1024 * 1024
export const QR_DECODE_MAX_EDGE = 1600
export const QR_MAX_TEXT_LENGTH = 4000

export type QrErrorCorrection = 'L' | 'M' | 'Q' | 'H'

export interface QrImageFile {
  size: number
  type: string
}

export interface QrDecodeSize {
  width: number
  height: number
  scale: number
}

export function qrImageFileError(
  file: QrImageFile,
  translate: (key: 'invalidType' | 'invalidFile' | 'tooLarge', params?: { count: number }) => string = (key, params) => {
    if (key === 'invalidType') return '请选择图片文件'
    if (key === 'invalidFile') return '图片文件无效'
    return `图片不能超过 ${params?.count ?? 10} MB`
  },
): string | null {
  if (!file.type.startsWith('image/')) return translate('invalidType')
  if (!Number.isFinite(file.size) || file.size <= 0) return translate('invalidFile')
  if (file.size > QR_IMAGE_MAX_BYTES) {
    return translate('tooLarge', { count: QR_IMAGE_MAX_BYTES / 1024 / 1024 })
  }
  return null
}

export function fitQrDecodeSize(
  width: number,
  height: number,
  maxEdge = QR_DECODE_MAX_EDGE,
): QrDecodeSize {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { width: 0, height: 0, scale: 1 }
  }
  const limit = Number.isFinite(maxEdge) && maxEdge > 0 ? maxEdge : QR_DECODE_MAX_EDGE
  const scale = Math.min(1, limit / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    scale,
  }
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value.trim())
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export async function createQrDataUrl(
  text: string,
  level: QrErrorCorrection = 'M',
  size = 512,
): Promise<string> {
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: level,
    width: size,
    margin: 2,
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  })
}

export function decodeQrPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): string | null {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    data.length < width * height * 4
  ) {
    return null
  }
  try {
    const result = jsQR(data, width, height, { inversionAttempts: 'attemptBoth' })
    return result?.data ?? null
  } catch {
    return null
  }
}
