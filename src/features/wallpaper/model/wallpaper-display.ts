import {
  COLOR_WALLPAPERS,
  DYNAMIC_WALLPAPERS,
  OFFICIAL_WALLPAPERS,
  findWallpaperItem,
} from '@/config/wallpapers'
import type {
  MessageCatalog,
  MessageKey,
  TranslationParams,
} from '@/lib/i18n'
import type {
  BackgroundEffect,
  WallpaperItem,
  WallpaperKind,
  WallpaperState,
} from '@/types'

export const WALLPAPER_COLORS = [
  { id: 'lime', color: '#5DB31F', legacyName: '青柠' },
  { id: 'orange', color: '#FF5B1F', legacyName: '活力橙' },
  { id: 'amber', color: '#E89B0C', legacyName: '琥珀' },
  { id: 'rose', color: '#EC4466', legacyName: '樱桃' },
  { id: 'violet', color: '#8B5CF6', legacyName: '葡萄' },
  { id: 'ocean', color: '#2F7BF6', legacyName: '海蓝' },
  { id: 'teal', color: '#0FA595', legacyName: '青碧' },
  { id: 'mist', color: '#F2EFE8', legacyName: '雾白' },
  { id: 'graphite', color: '#2B2E33', legacyName: '石墨' },
  { id: 'salt', color: '#DCE7EA', legacyName: '海盐' },
] as const

const OFFICIAL_TAG_IDS: Record<string, string> = {
  山川: 'landscape',
  湖泊: 'lake',
  海岸: 'coast',
  森林: 'forest',
  荒漠: 'desert',
  雪景: 'snow',
  秋色: 'autumn',
  星空: 'starry',
  抽象: 'abstract',
  极简: 'minimal',
}

type DisplayTranslator = (
  key: MessageKey<MessageCatalog>,
  params?: TranslationParams,
) => string

function displayKey(key: string) {
  return key as MessageKey<MessageCatalog>
}

function message(
  t: DisplayTranslator,
  key: string,
  fallback: string,
  params?: TranslationParams,
) {
  const value = t(displayKey(key), params)
  return value === key || !value.trim() ? fallback : value
}

function colorId(color?: string) {
  return WALLPAPER_COLORS.find(
    (item) => item.color.toLowerCase() === color?.toLowerCase(),
  )?.id
}

function officialTitle(t: DisplayTranslator, item: WallpaperItem) {
  return message(
    t,
    `wallpaper.official.items.${item.id}.title`,
    item.title,
  )
}

function officialTag(t: DisplayTranslator, tag?: string) {
  if (!tag) return undefined
  const tagId = OFFICIAL_TAG_IDS[tag]
  return tagId
    ? message(t, `wallpaper.official.tags.${tagId}`, tag)
    : tag
}

function dynamicTitle(t: DisplayTranslator, item: WallpaperItem) {
  const index = DYNAMIC_WALLPAPERS.findIndex((candidate) => candidate.id === item.id)
  return index < 0
    ? item.title
    : message(t, 'wallpaper.dynamic.itemTitle', item.title, {
        number: String(index + 1).padStart(2, '0'),
      })
}

function colorTitle(t: DisplayTranslator, item: WallpaperItem) {
  const id = colorId(item.color ?? item.id)
  return id
    ? message(t, `wallpaper.color.names.${id}`, item.title)
    : item.title
}

export function wallpaperItemTitle(
  t: DisplayTranslator,
  item: WallpaperItem,
) {
  if (item.kind === 'official') return officialTitle(t, item)
  if (item.kind === 'dynamic') return dynamicTitle(t, item)
  if (item.kind === 'color') return colorTitle(t, item)
  return item.title
}

export function wallpaperItemSubtitle(
  t: DisplayTranslator,
  item: WallpaperItem,
) {
  if (item.kind === 'official') {
    const index = OFFICIAL_WALLPAPERS.findIndex(
      (candidate) => candidate.id === item.id,
    )
    return message(t, 'wallpaper.official.subtitle', item.subtitle ?? '', {
      number: String(index + 1).padStart(2, '0'),
      tag: officialTag(t, item.tag) ?? item.tag ?? '',
    })
  }
  if (item.kind === 'dynamic') {
    return message(t, 'wallpaper.dynamic.subtitle', item.subtitle ?? '')
  }
  return item.subtitle
}

export function wallpaperKindLabel(
  t: DisplayTranslator,
  kind: WallpaperKind,
) {
  const key = kind.replace('-', '') as
    | 'official'
    | 'bing'
    | 'dynamic'
    | 'color'
    | 'customimage'
    | 'customvideo'
  return message(t, `wallpaper.kinds.${key}`, kind)
}

export function backgroundEffectLabel(
  t: DisplayTranslator,
  effect: BackgroundEffect,
) {
  return message(t, `wallpaper.backgroundEffects.${effect}`, effect)
}

export function wallpaperTitle(
  t: DisplayTranslator,
  wallpaper: WallpaperState,
) {
  const item =
    findWallpaperItem(wallpaper.kind, wallpaper.id) ??
    (wallpaper.kind === 'color'
      ? COLOR_WALLPAPERS.find(
          (candidate) =>
            candidate.color?.toLowerCase() === wallpaper.color?.toLowerCase(),
        )
      : undefined)
  if (item) return wallpaperItemTitle(t, item)
  return (
    wallpaper.title?.trim() ||
    message(t, 'wallpaper.current.fallback', wallpaper.id)
  )
}

export function wallpaperColorName(t: DisplayTranslator, color: string) {
  const id = colorId(color)
  return id
    ? message(t, `wallpaper.color.names.${id}`, color)
    : color
}

export function typedWallpaperKey<T extends MessageCatalog>(
  key: string,
): MessageKey<T> {
  return key as MessageKey<T>
}
