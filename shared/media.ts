export const MAX_IMAGE_BYTES = 10 * 1024 * 1024
export const MAX_VIDEO_BYTES = 30 * 1024 * 1024
export const MAX_ACCOUNT_BYTES = 500 * 1024 * 1024

const MEDIA_EXTENSIONS = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
  ['image/avif', '.avif'],
  ['video/mp4', '.mp4'],
  ['video/webm', '.webm'],
])
const MP4_BRANDS = new Set([
  'isom', 'iso2', 'iso3', 'iso4', 'iso5', 'iso6', 'iso7', 'iso8', 'iso9',
  'mp41', 'mp42', 'avc1', 'M4V ', 'MSNV', 'dash',
])

export function mediaExtensionForType(type: string) {
  return MEDIA_EXTENSIONS.get(type) ?? null
}

export function mediaLimitForType(type: string) {
  if (!MEDIA_EXTENSIONS.has(type)) return 0
  if (type.startsWith('image/')) return MAX_IMAGE_BYTES
  if (type.startsWith('video/')) return MAX_VIDEO_BYTES
  return 0
}

function hasBytes(bytes: Uint8Array, offset: number, signature: readonly number[]) {
  return signature.every((byte, index) => bytes[offset + index] === byte)
}

function hasText(bytes: Uint8Array, offset: number, text: string) {
  return [...text].every((character, index) => bytes[offset + index] === character.charCodeAt(0))
}

function containerBrands(bytes: Uint8Array) {
  if (bytes.length < 16 || !hasText(bytes, 4, 'ftyp')) return []
  const boxSize = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0)
  if (boxSize < 16 || boxSize > bytes.length || boxSize % 4 !== 0) return []
  const brands = [String.fromCharCode(...bytes.subarray(8, 12))]
  for (let offset = 16; offset + 4 <= boxSize; offset += 4) {
    brands.push(String.fromCharCode(...bytes.subarray(offset, offset + 4)))
  }
  return brands
}

export function matchesMediaSignature(
  type: string,
  bytes: Uint8Array,
  fileSize = bytes.byteLength,
) {
  switch (type) {
    case 'image/jpeg':
      return hasBytes(bytes, 0, [0xff, 0xd8, 0xff])
    case 'image/png':
      return hasBytes(bytes, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    case 'image/gif':
      return hasText(bytes, 0, 'GIF87a') || hasText(bytes, 0, 'GIF89a')
    case 'image/webp':
      return (
        bytes.length >= 12 &&
        hasText(bytes, 0, 'RIFF') &&
        new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(4, true) + 8 === fileSize &&
        hasText(bytes, 8, 'WEBP')
      )
    case 'image/avif':
      return containerBrands(bytes).some((brand) => brand === 'avif' || brand === 'avis')
    case 'video/mp4': {
      const brands = containerBrands(bytes)
      return (
        !brands.some((brand) => ['avif', 'avis', 'heic', 'heix', 'mif1'].includes(brand)) &&
        brands.some((brand) => MP4_BRANDS.has(brand))
      )
    }
    case 'video/webm':
      if (!hasBytes(bytes, 0, [0x1a, 0x45, 0xdf, 0xa3])) return false
      for (let offset = 4; offset + 7 <= bytes.length; offset += 1) {
        if (
          hasBytes(bytes, offset, [0x42, 0x82]) &&
          bytes[offset + 2] === 0x84 &&
          hasText(bytes, offset + 3, 'webm')
        ) {
          return true
        }
      }
      return false
    default:
      return false
  }
}

export function mediaLimitLabel(type: string) {
  const limit = mediaLimitForType(type)
  if (limit === MAX_IMAGE_BYTES) return '图片上限 10MB'
  if (limit === MAX_VIDEO_BYTES) return '视频上限 30MB'
  return '仅支持图片、MP4 或 WebM 视频'
}
