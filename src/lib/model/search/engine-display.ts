import { BUILTIN_ENGINES } from '@/config/search-engines'
import type {
  MessageCatalog,
  MessageKey,
  TranslationParams,
} from '@/lib/i18n/types'
import type { SearchEngine, SearchEngineCategory } from '@/types'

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

export type EngineCategoryMessageKey =
  `engineCategories.${(typeof ENGINE_CATEGORY_IDS)[SearchEngineCategory]}`

type DisplayTranslator = (
  key: MessageKey<MessageCatalog>,
  params?: TranslationParams,
) => string

const BUILTIN_BY_ID = new Map(
  BUILTIN_ENGINES.map((engine) => [engine.id, engine]),
)

function message(
  t: DisplayTranslator,
  key: string,
  fallback: string,
) {
  const value = t(key as MessageKey<MessageCatalog>)
  return value === key || !value.trim() ? fallback : value
}

export function engineCategoryLabel(
  t: DisplayTranslator,
  category: SearchEngineCategory,
) {
  return message(
    t,
    `engineCategories.${ENGINE_CATEGORY_IDS[category]}`,
    category,
  )
}

export function engineDisplayName(
  t: DisplayTranslator,
  engine: Pick<SearchEngine, 'id' | 'name' | 'builtin'>,
) {
  if (!engine.builtin) return engine.name
  const builtin = BUILTIN_BY_ID.get(engine.id)
  if (!builtin || builtin.name !== engine.name) return engine.name
  return message(t, `searchEngines.${engine.id}`, engine.name)
}

export function engineMatchesKeyword(
  t: DisplayTranslator,
  engine: SearchEngine,
  keyword: string,
) {
  const normalized = keyword.trim().toLocaleLowerCase()
  if (!normalized) return true
  return [engine.name, engineDisplayName(t, engine), engine.host ?? ''].some(
    (value) => value.toLocaleLowerCase().includes(normalized),
  )
}
