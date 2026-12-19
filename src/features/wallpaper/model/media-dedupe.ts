import { translateCurrentMessage } from '@/lib/i18n/current'
import { LocalizedError } from '@/lib/i18n/errors'
import type { MediaRecord } from '@/lib/storage/media-store'

export type DigestFn = (blob: Blob) => Promise<string>

type MediaCandidate = Pick<
  MediaRecord,
  'id' | 'type' | 'size' | 'blob' | 'createdAt'
>

const digestCache = new Map<string, Promise<string>>()

export function findMediaCandidates<T extends Pick<MediaRecord, 'type' | 'size'>>(
  records: readonly T[],
  file: Pick<File, 'type' | 'size'>,
) {
  return records.filter(
    (record) => record.type === file.type && record.size === file.size,
  )
}

export async function sha256Hex(blob: Blob) {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) {
    throw new LocalizedError(
      translateCurrentMessage('wallpaper.media.digestUnsupported'),
    )
  }
  const digest = await subtle.digest('SHA-256', await blob.arrayBuffer())
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}

function recordDigestKey(record: MediaCandidate) {
  return `${record.id}:${record.createdAt}:${record.size}`
}

async function digestRecord(record: MediaCandidate, digest: DigestFn) {
  if (digest !== sha256Hex) return digest(record.blob)

  const key = recordDigestKey(record)
  const cached = digestCache.get(key)
  if (cached) return cached
  const pending = sha256Hex(record.blob).catch((error) => {
    digestCache.delete(key)
    throw error
  })
  digestCache.set(key, pending)
  return pending
}

export async function findDuplicateMedia<T extends MediaCandidate>(
  records: readonly T[],
  file: Blob & Pick<File, 'type' | 'size'>,
  digest: DigestFn = sha256Hex,
): Promise<T | null> {
  const candidates = findMediaCandidates(records, file)
  if (candidates.length === 0) return null

  let fileDigest: string
  try {
    fileDigest = await digest(file)
  } catch {
    return null
  }

  for (const candidate of candidates) {
    try {
      if ((await digestRecord(candidate, digest)) === fileDigest) return candidate
    } catch {
      // 单个旧文件读取失败时继续尝试其他候选，不阻断正常上传。
    }
  }
  return null
}

export function clearMediaDigestCache() {
  digestCache.clear()
}
