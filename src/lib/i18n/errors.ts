export class LocalizedError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LocalizedError'
  }
}

export function localizedErrorMessage(
  error: unknown,
  fallback: string,
): string {
  return error instanceof LocalizedError && error.message.trim()
    ? error.message
    : fallback
}
