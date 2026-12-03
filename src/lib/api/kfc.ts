import { sixtyEndpoint } from './sixty'

export const KFC_PATH = '/v2/kfc'

export interface KfcCopy {
  index: number
  text: string
}

export function kfcEndpoint(api: string | undefined): string {
  return sixtyEndpoint(api, KFC_PATH)
}

export function normalizeKfc(input: unknown): KfcCopy {
  if (typeof input === 'string') {
    return { index: 0, text: input.trim() }
  }
  if (!input || typeof input !== 'object') {
    return { index: 0, text: '' }
  }
  const root = input as Record<string, unknown>
  const source =
    root.data && typeof root.data === 'object' && !Array.isArray(root.data)
      ? (root.data as Record<string, unknown>)
      : root
  const index = Number(source.index)
  const text = source.kfc ?? source.text ?? source.content
  return {
    index: Number.isFinite(index) && index > 0 ? Math.round(index) : 0,
    text: typeof text === 'string' ? text.trim() : '',
  }
}
