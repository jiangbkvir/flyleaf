import { SEED_SITES } from '@/config/seed-sites'
import type {
  MessageCatalog,
  MessageKey,
  TranslationParams,
} from '@/lib/i18n/types'
import type { BookmarkCategory, BookmarkGroup, LinkItem } from '@/types'

type DisplayTranslator = (
  key: MessageKey<MessageCatalog>,
  params?: TranslationParams,
) => string

export const SEED_CATEGORY_KEYS: Record<string, string> = {
  'seed-cat-日常': 'daily',
  'seed-cat-生活': 'life',
  'seed-cat-娱乐': 'fun',
  'seed-cat-学习': 'learn',
  'seed-cat-开发': 'dev',
  'seed-cat-AI': 'ai',
}

export const SEED_GROUP_KEYS: Record<string, string> = Object.fromEntries(
  SEED_SITES.categories.flatMap((category) =>
    category.groups.map((group) => [group.id, group.id]),
  ),
)

export const SEED_LINK_KEYS: Record<string, string> = Object.fromEntries(
  SEED_SITES.categories.flatMap((category) =>
    category.groups.flatMap((group) =>
      group.links.map((link) => [link.id, link.id]),
    ),
  ),
)

const SEED_CATEGORY_BY_ID = new Map(
  SEED_SITES.categories.map((category) => [category.id, category]),
)
const SEED_GROUP_BY_ID = new Map(
  SEED_SITES.categories.flatMap((category) =>
    category.groups.map((group) => [group.id, group] as const),
  ),
)
const SEED_LINK_BY_ID = new Map(
  SEED_SITES.categories.flatMap((category) =>
    category.groups.flatMap((group) =>
      group.links.map((link) => [link.id, link] as const),
    ),
  ),
)

function message(
  t: DisplayTranslator,
  key: string,
  fallback: string,
) {
  const value = t(key as MessageKey<MessageCatalog>)
  return value === key || !value.trim() ? fallback : value
}

export function siteCategoryLabel(
  t: DisplayTranslator,
  category: Pick<BookmarkCategory, 'id' | 'name'>,
) {
  const seed = SEED_CATEGORY_BY_ID.get(category.id)
  const key = SEED_CATEGORY_KEYS[category.id]
  if (!seed || !key || seed.name !== category.name) return category.name
  return message(t, `seedSites.categories.${key}`, category.name)
}

export function siteGroupLabel(
  t: DisplayTranslator,
  group: Pick<BookmarkGroup, 'id' | 'name'>,
) {
  const seed = SEED_GROUP_BY_ID.get(group.id)
  if (!seed || !SEED_GROUP_KEYS[group.id] || seed.name !== group.name) {
    return group.name
  }
  return message(t, `seedSites.groups.${group.id}`, group.name)
}

export function siteLinkTitle(
  t: DisplayTranslator,
  link: Pick<LinkItem, 'id' | 'title'>,
) {
  const seed = SEED_LINK_BY_ID.get(link.id)
  if (!seed || !SEED_LINK_KEYS[link.id] || seed.title !== link.title) {
    return link.title
  }
  return message(t, `seedSites.links.${link.id}`, link.title)
}
