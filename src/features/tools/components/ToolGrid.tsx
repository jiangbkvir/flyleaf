import GridLayout, { type Layout } from 'react-grid-layout'
import { gridBounds, minSize } from 'react-grid-layout/core'
import 'react-grid-layout/css/styles.css'
import type { ToolLayoutItem, ToolPageData } from '@/types'
import { cn } from '@/lib/utils'
import {
  TOOLS_COLS,
  TOOLS_MIN_H,
  TOOLS_MIN_W,
  TOOLS_ROW_GAP,
  TOOLS_ROW_HEIGHT,
} from '@/lib/model/tools/layout'
import { DeferredToolCard } from './DeferredToolCard'
import { RESIZE_HANDLES, renderResizeHandle } from './resize-handles'

interface ToolGridProps {
  width: number
  activePage: ToolPageData
  draggingId: string | null
  onLayoutChange: (layout: Layout) => void
  onDragStart: (layout: Layout, oldItem: Layout[number] | null) => void
  onDrag: (
    layout: Layout,
    oldItem: Layout[number] | null,
    newItem: Layout[number] | null,
    placeholder: Layout[number] | null,
    event: Event,
  ) => void
  onDragStop: (
    layout: Layout,
    oldItem: Layout[number] | null,
    newItem: Layout[number] | null,
    placeholder: Layout[number] | null,
    event: Event,
  ) => void
  onDelete: (item: ToolLayoutItem) => void
  onDuplicate: (item: ToolLayoutItem) => void
  onOpenSettings: (instanceId: string) => void
  onRenameCard: (instanceId: string) => void
  onRenameGroup: (item: ToolLayoutItem) => void
  onSetActive: (groupId: string, childId: string) => void
  onUngroup: (groupId: string, childId: string) => void
}

export function ToolGrid({
  width,
  activePage,
  draggingId,
  onLayoutChange,
  onDragStart,
  onDrag,
  onDragStop,
  onDelete,
  onDuplicate,
  onOpenSettings,
  onRenameCard,
  onRenameGroup,
  onSetActive,
  onUngroup,
}: ToolGridProps) {
  return (
    <GridLayout
      key={activePage.id}
      className="animate-tab-panel-in"
      width={width}
      layout={activePage.layout}
      onLayoutChange={onLayoutChange}
      onDragStart={onDragStart}
      onDrag={onDrag}
      onDragStop={onDragStop}
      gridConfig={{
        cols: TOOLS_COLS,
        rowHeight: TOOLS_ROW_HEIGHT,
        margin: [TOOLS_ROW_GAP, TOOLS_ROW_GAP],
        containerPadding: [0, 0],
        maxRows: Infinity,
      }}
      dragConfig={{ handle: '.drag-handle', cancel: 'button, a', threshold: 3 }}
      resizeConfig={{
        handles: RESIZE_HANDLES,
        handleComponent: renderResizeHandle,
      }}
      constraints={[gridBounds, minSize(TOOLS_MIN_W, TOOLS_MIN_H)]}
    >
      {activePage.layout.map((item) => (
        <div
          key={item.i}
          data-tool-card-id={item.i}
          className={cn(
            'h-full min-h-0 rounded-[20px] transition-[box-shadow,transform,opacity] duration-200',
            draggingId === item.i && 'pointer-events-none z-20 opacity-95',
          )}
        >
          <DeferredToolCard
            item={item}
            onDelete={() => onDelete(item)}
            onDuplicate={() => onDuplicate(item)}
            onOpenSettings={onOpenSettings}
            onRenameCard={onRenameCard}
            onRenameGroup={() => onRenameGroup(item)}
            onSetActive={onSetActive}
            onUngroup={onUngroup}
          />
        </div>
      ))}
    </GridLayout>
  )
}
