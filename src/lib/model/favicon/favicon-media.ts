import { FAVICON_SIZE, type Settings } from '@/types'
import {
  MAX_IMAGE_BYTES,
  matchesMediaSignature,
  mediaExtensionForType,
  mediaLimitForType,
} from '@/config/media'
import {
  resolveCustomMediaBlob,
  type MediaRecord,
} from '@/lib/storage/media-store'
import { createId } from '@/lib/utils'
import { translateCurrent } from '@/lib/i18n/current'

const FAVICON_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
])

const FAVICON_MIME = 'image/png'
const FAVICON_NAME = 'favicon.png'

export class FaviconImageError extends Error {
  constructor(key: string) {
    super(key)
    this.name = 'FaviconImageError'
  }
}

export function isSupportedFaviconType(type: string) {
  return FAVICON_TYPES.has(type)
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new FaviconImageError('settingsPanels.faviconInvalidImage'))
    }
    image.src = url
  })
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new FaviconImageError('settingsPanels.faviconProcessFailed'))
      },
      FAVICON_MIME,
    )
  })
}

export async function normalizeFaviconFile(file: File): Promise<MediaRecord> {
  if (!isSupportedFaviconType(file.type)) {
    throw new FaviconImageError('settingsPanels.faviconUnsupportedType')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new FaviconImageError('settingsPanels.faviconTooLarge')
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (!matchesMediaSignature(file.type, bytes, file.size)) {
    throw new FaviconImageError('settingsPanels.faviconInvalidImage')
  }
  const image = await loadImage(file)
  const canvas = document.createElement('canvas')
  canvas.width = FAVICON_SIZE
  canvas.height = FAVICON_SIZE
  const context = canvas.getContext('2d')
  if (!context) {
    throw new FaviconImageError('settingsPanels.faviconProcessFailed')
  }
  const side = Math.min(image.naturalWidth, image.naturalHeight)
  if (side <= 0) {
    throw new FaviconImageError('settingsPanels.faviconInvalidImage')
  }
  context.drawImage(
    image,
    (image.naturalWidth - side) / 2,
    (image.naturalHeight - side) / 2,
    side,
    side,
    0,
    0,
    FAVICON_SIZE,
    FAVICON_SIZE,
  )
  const blob = await canvasToBlob(canvas)
  if (
    blob.type !== FAVICON_MIME ||
    blob.size === 0 ||
    blob.size > mediaLimitForType(FAVICON_MIME) ||
    !matchesMediaSignature(FAVICON_MIME, new Uint8Array(await blob.arrayBuffer()), blob.size)
  ) {
    throw new FaviconImageError('settingsPanels.faviconProcessFailed')
  }
  return {
    id: createId('media'),
    name: FAVICON_NAME,
    type: FAVICON_MIME,
    size: blob.size,
    blob,
    createdAt: Date.now(),
  }
}

export function faviconMediaId(settings: Settings): string | null {
  const mediaId = settings.appearance.favicon?.mediaId
  if (!mediaId || !/^[a-zA-Z0-9_-]+$/.test(mediaId)) return null
  return mediaId
}

export function collectFaviconMediaIds(settings: Settings): string[] {
  const id = faviconMediaId(settings)
  return id ? [id] : []
}

export async function resolveFaviconBlob(
  settings: Settings,
  accountId?: string,
): Promise<Blob | null> {
  const mediaId = faviconMediaId(settings)
  if (!mediaId) return null
  const blob = await resolveCustomMediaBlob(mediaId, accountId)
  if (!blob) return null
  const bytes = new Uint8Array(await blob.arrayBuffer())
  if (!matchesMediaSignature(FAVICON_MIME, bytes, blob.size)) return null
  return blob.type === FAVICON_MIME ? blob : new Blob([bytes], { type: FAVICON_MIME })
}

export function faviconStorageName(mediaId: string, type: string) {
  const extension = mediaExtensionForType(type) ?? '.png'
  return `favicon-${mediaId}${extension}`
}

export function faviconLocalizedError(error: unknown): string {
  if (error instanceof FaviconImageError) {
    return translateCurrent(error.message as never)
  }
  return translateCurrent('settingsPanels.faviconProcessFailed')
}
