import type { SearchEngineCategory } from '@/types'

export const ENGINE_CATEGORY_IDS = {
  搜索: 'search',
  AI: 'ai',
  社区: 'community',
  影音: 'media',
  购物: 'shopping',
  生活: 'life',
  工具: 'tools',
  图片: 'images',
} as const satisfies Record<SearchEngineCategory, string>

export type EngineCategoryMessageKey = `engineCategories.${(typeof ENGINE_CATEGORY_IDS)[SearchEngineCategory]}`
