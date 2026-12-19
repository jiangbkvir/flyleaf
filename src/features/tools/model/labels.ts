import { getWidget } from '@/widgets/registry'
import { cardTypeOf } from '@/lib/model/tools/layout'
import { pageLabel } from '@/lib/model/tools/page-label'
import { widgetTitle } from '@/widgets/i18n/meta'
import type { I18nRuntime } from '@/lib/i18n'
import type { ToolsData } from '@/types'

export { pageLabel }

export function cardDisplayTitle(
  instanceId: string,
  cards: ToolsData['cards'],
  i18n?: Pick<I18nRuntime, 'locale' | 'widgetMessages'>,
) {
  const card = cards[instanceId]
  if (card?.name?.trim()) return card.name.trim()
  const def = getWidget(cardTypeOf(instanceId))
  return def && i18n ? widgetTitle(i18n, def.id) : cardTypeOf(instanceId)
}
