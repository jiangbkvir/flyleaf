import type { I18nRuntime } from '@/lib/i18n/runtime'
import { translateCurrent } from '@/lib/i18n/current'
import type { ToolPageData } from '@/types'

const DEFAULT_PAGE_KEYS: Record<
  string,
  'tools.defaultPages.work' | 'tools.defaultPages.info'
> = {
  'page-1': 'tools.defaultPages.work',
  'page-2': 'tools.defaultPages.info',
}

const LEGACY_DEFAULT_TITLES: Record<string, string> = {
  'page-1': '工作页',
  'page-2': '资讯页',
}

export function pageLabel(
  page: ToolPageData,
  index: number,
  i18n?: Pick<I18nRuntime, 't'>,
) {
  const title = page.title?.trim()
  const key = DEFAULT_PAGE_KEYS[page.id]
  if (title && title !== LEGACY_DEFAULT_TITLES[page.id]) return title
  if (i18n && key) return i18n.t(key)
  return (
    title ||
    i18n?.t('common.pageNumber', { page: index + 1 }) ||
    translateCurrent('common.pageNumber', { page: index + 1 })
  )
}
