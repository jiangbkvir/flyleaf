import { useInViewOnce } from '@/lib/ui/use-in-view-once'
import type { ToolLayoutItem } from '@/types'
import { ToolLayoutCard } from './ToolCard'

export function DeferredToolCard({
  item,
  onDelete,
  onDuplicate,
  onOpenSettings,
  onRenameCard,
  onRenameGroup,
  onSetActive,
  onUngroup,
}: {
  item: ToolLayoutItem
  onDelete: () => void
  onDuplicate: () => void
  onOpenSettings: (instanceId: string) => void
  onRenameCard: (instanceId: string) => void
  onRenameGroup: () => void
  onSetActive: (groupId: string, childId: string) => void
  onUngroup: (groupId: string, childId: string) => void
}) {
  const { ref: inViewRef, inView } = useInViewOnce<HTMLDivElement>('240px 0px')

  return (
    <div ref={inViewRef} className="h-full min-h-0">
      {inView ? (
        <ToolLayoutCard
          item={item}
          onDelete={onDelete}
          onDuplicate={onDuplicate}
          onOpenSettings={onOpenSettings}
          onRenameCard={onRenameCard}
          onRenameGroup={onRenameGroup}
          onSetActive={onSetActive}
          onUngroup={onUngroup}
        />
      ) : (
        <div
          aria-hidden="true"
          className="glass-panel h-full rounded-[20px] opacity-50"
        />
      )}
    </div>
  )
}
