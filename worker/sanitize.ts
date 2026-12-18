import { isHttpUrl } from '../shared/http-url'

export { isHttpUrl }

export function isSafeIconUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  return (
    isHttpUrl(trimmed) ||
    /^\/[^/]/.test(trimmed) ||
    /^data:image\//i.test(trimmed)
  )
}
