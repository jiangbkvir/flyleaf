export type LegacyReadStatus = 'ok' | 'missing' | 'invalid' | 'unavailable'

export interface LegacyReadResult<T> {
  status: LegacyReadStatus
  data: T | null
}
