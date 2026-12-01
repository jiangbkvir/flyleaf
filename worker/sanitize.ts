const HTTP_PROTOCOL = /^https?:\/\//i

export function isHttpUrl(value: unknown): value is string {
  return typeof value === 'string' && HTTP_PROTOCOL.test(value.trim())
}

export function isSafeIconUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  return (
    HTTP_PROTOCOL.test(trimmed) ||
    /^\/[^/]/.test(trimmed) ||
    /^data:image\//i.test(trimmed)
  )
}
