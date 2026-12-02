import { getWidget } from '@/widgets/registry'
import { cardTypeOf } from '@/lib/model/tools/layout'
import type { ToolPageData, ToolsData } from '@/types'

export function pageLabel(page: ToolPageData, index: number) {
  return page.title?.trim() || `第 ${index + 1} 页`
}

export function cardDisplayTitle(instanceId: string, cards: ToolsData['cards']) {
  const card = cards[instanceId]
  if (card?.name?.trim()) return card.name.trim()
  const def = getWidget(cardTypeOf(instanceId))
  return def?.title ?? cardTypeOf(instanceId)
}
