import type { LocaleBundle } from '@/lib/i18n'
import { loadCoreMessages } from '@/lib/i18n/load-messages'
import { loadWidgetMessages } from '@/widgets/i18n/load-widget-messages'
import type { SupportedLocale } from '@/types'

export async function loadLocaleBundle(
  locale: SupportedLocale,
): Promise<LocaleBundle> {
  const [messages, widgetMessages] = await Promise.all([
    loadCoreMessages(locale),
    loadWidgetMessages(locale),
  ])
  return { messages, widgetMessages }
}
