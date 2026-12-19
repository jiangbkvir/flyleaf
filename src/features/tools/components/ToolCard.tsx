import { Suspense } from 'react'
import { Pencil } from 'lucide-react'
import { useApp } from '@/store/app-store'
import type { ToolLayoutItem } from '@/types'
import { DashboardCard } from '@/widgets/frame/DashboardCard'
import { WidgetCardProvider } from '@/widgets/kit/card-context'
import { WidgetBodyFallback } from '@/widgets/kit/body-fallback'
import { getWidget } from '@/widgets/registry'
import { CardTabs } from '@/components/CardTabs'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { cardTypeOf, isGroupItem } from '@/lib/model/tools/layout'
import { cardDisplayTitle } from '../model/labels'
import { useI18n } from '@/lib/i18n'
import { widgetTitle } from '@/widgets/i18n/meta'

function SingleToolCard({
  instanceId,
  onDelete,
  onDuplicate,
  onRename,
  onUngroup,
  onOpenSettings,
}: {
  instanceId: string
  onDelete: () => void
  onDuplicate: () => void
  onRename: () => void
  onUngroup?: () => void
  onOpenSettings: (instanceId: string) => void
}) {
  const { tools } = useApp()
  const i18n = useI18n()
  const typeId = cardTypeOf(instanceId)
  const def = getWidget(typeId)
  const config = tools.cards[instanceId]
  if (!def) return null
  const title = config?.name?.trim() || widgetTitle(i18n, def.id)
  const Icon = def.icon
  return (
    <WidgetCardProvider instanceId={instanceId} type={typeId}>
      <DashboardCard
        title={title}
        label={title}
        icon={<Icon className="size-4" strokeWidth={1.9} />}
        maxRows={def.maxRows}
        fillHeight={def.fillHeight ?? false}
        fullscreenPresentation={def.fullscreenPresentation}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
        onRename={onRename}
        onSettings={def.Settings ? () => onOpenSettings(instanceId) : undefined}
        inlineSettings={def.Settings ? <def.Settings /> : undefined}
        onUngroup={onUngroup}
        resetKey={instanceId}
      >
        <Suspense fallback={<WidgetBodyFallback />}>
          <def.Body />
        </Suspense>
      </DashboardCard>
    </WidgetCardProvider>
  )
}

export function ToolLayoutCard({
  item,
  onDelete,
  onDuplicate,
  onRenameCard,
  onRenameGroup,
  onSetActive,
  onUngroup,
  onOpenSettings,
}: {
  item: ToolLayoutItem
  onDelete: () => void
  onDuplicate: () => void
  onRenameCard: (instanceId: string) => void
  onRenameGroup: () => void
  onSetActive: (groupId: string, childId: string) => void
  onUngroup: (groupId: string, childId: string) => void
  onOpenSettings: (instanceId: string) => void
}) {
  const { tools } = useApp()
  const i18n = useI18n()
  const { t } = i18n
  if (!isGroupItem(item)) {
    return (
      <SingleToolCard
        instanceId={item.i}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
        onRename={() => onRenameCard(item.i)}
        onOpenSettings={onOpenSettings}
      />
    )
  }

  const activeId =
    item.activeId && item.children.includes(item.activeId)
      ? item.activeId
      : item.children[0]
  const activeDef = getWidget(cardTypeOf(activeId))
  if (!activeDef) return null
  const groupName = tools.cards[item.i]?.name?.trim()
  const title = groupName || cardDisplayTitle(activeId, tools.cards, i18n)
  const ActiveIcon = activeDef.icon
  const ActiveBody = activeDef.Body

  return (
    <WidgetCardProvider instanceId={activeId} type={cardTypeOf(activeId)}>
      <DashboardCard
        title={title}
        label={title}
        icon={<ActiveIcon className="size-4" strokeWidth={1.9} />}
        maxRows={activeDef.maxRows}
        fillHeight={activeDef.fillHeight ?? false}
        fullscreenPresentation={activeDef.fullscreenPresentation}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
        onRename={() => onRenameCard(activeId)}
        onSettings={
          activeDef.Settings ? () => onOpenSettings(activeId) : undefined
        }
        inlineSettings={activeDef.Settings ? <activeDef.Settings /> : undefined}
        onUngroup={() => onUngroup(item.i, activeId)}
        resetKey={activeId}
        menuExtra={
          <DropdownMenuItem onSelect={onRenameGroup}>
            <Pencil className="size-3.5" />
            {t('tools.renameGroup')}
          </DropdownMenuItem>
        }
        bodyClassName="flex min-h-0 flex-1 flex-col overflow-hidden p-0"
      >
        <div className="border-b border-[var(--line)] px-3 py-2">
          <CardTabs
            value={activeId}
            options={item.children.map((childId) => ({
              value: childId,
              label: cardDisplayTitle(childId, tools.cards, i18n),
            }))}
            onChange={(childId) => onSetActive(item.i, childId)}
            label={t('tools.combineCards')}
            className="max-w-full"
          />
        </div>
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-3.5">
          <Suspense fallback={<WidgetBodyFallback />}>
            <ActiveBody />
          </Suspense>
        </div>
      </DashboardCard>
    </WidgetCardProvider>
  )
}
