import { TAB_TITLE_MAX_LENGTH } from '@/types/tab'

export function normalizeTabTitle(value?: string): string | undefined {
  const title = value?.trim().slice(0, TAB_TITLE_MAX_LENGTH)
  return title || undefined
}

export function workspaceTabTitle(
  customTitle: string | undefined,
  fallbackTitle: string,
): string {
  return normalizeTabTitle(customTitle) ?? fallbackTitle
}
