export const MAX_IMAGE_BYTES = 10 * 1024 * 1024
export const MAX_VIDEO_BYTES = 30 * 1024 * 1024
export const MAX_ACCOUNT_BYTES = 500 * 1024 * 1024

export function mediaLimitForType(type: string) {
  if (type.startsWith('image/')) return MAX_IMAGE_BYTES
  if (type.startsWith('video/')) return MAX_VIDEO_BYTES
  return 0
}

export function mediaLimitLabel(type: string) {
  const limit = mediaLimitForType(type)
  if (limit === MAX_IMAGE_BYTES) return '图片上限 10MB'
  if (limit === MAX_VIDEO_BYTES) return '视频上限 30MB'
  return '仅支持图片、MP4 或 WebM 视频'
}
