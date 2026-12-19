import type {
  MessageCatalog,
  MessageKey,
  TranslationParams,
} from '@/lib/i18n/types'
import type {
  BackgroundEffect,
  WallpaperTheme,
} from '@/types'

type DisplayTranslator = (
  key: MessageKey<MessageCatalog>,
  params?: TranslationParams,
) => string

function message(
  t: DisplayTranslator,
  key: string,
  fallback: string,
) {
  const value = t(key as MessageKey<MessageCatalog>)
  return value === key || !value.trim() ? fallback : value
}

export function accentPresetLabel(
  t: DisplayTranslator,
  preset: { id: string; name: string },
) {
  return message(t, `wallpaper.color.names.${preset.id}`, preset.name)
}

export function backgroundEffectLabel(
  t: DisplayTranslator,
  effect: BackgroundEffect,
) {
  return message(t, `wallpaper.backgroundEffects.${effect}`, effect)
}

export function backgroundEffectDescription(
  t: DisplayTranslator,
  theme: Pick<WallpaperTheme, 'id' | 'description'>,
) {
  return message(
    t,
    `wallpaper.backgroundEffectDescriptions.${theme.id}`,
    theme.description,
  )
}
