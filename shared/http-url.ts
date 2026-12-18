export function isHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const candidate = value.trim()
  if (!/^https?:\/\//i.test(candidate)) return false
  if ([...candidate].some((character) => character.charCodeAt(0) <= 32 || character.charCodeAt(0) === 127)) {
    return false
  }
  try {
    const url = new URL(candidate)
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    )
  } catch {
    return false
  }
}
