import type { SupportedLocale } from '@/types'
import type { WidgetMessageMap } from '@/lib/i18n'

type Loader = () => Promise<{ default: WidgetMessageMap }>

const loaders: Record<SupportedLocale, Loader> = {
  'zh-CN': () => import('./zh-CN'),
  'zh-TW': () => import('./zh-TW'),
  'en-US': () => import('./en-US'),
  'ja-JP': () => import('./ja-JP'),
}

export async function loadWidgetMessages(
  locale: SupportedLocale,
): Promise<WidgetMessageMap> {
  return (await loaders[locale]()).default
}
