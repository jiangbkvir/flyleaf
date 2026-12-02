import { useState } from 'react'
import { StickyNote } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet'
import type { BoardTab } from '@/types'
import { BoardBody, BoardTabs } from './BoardContent'
import { readPanelState, writePanelState } from './panel-state'

export function BoardDrawer({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [tab, setTab] = useState<BoardTab>(() => readPanelState().tab)

  function changeTab(next: BoardTab) {
    setTab(next)
    writePanelState({ tab: next })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="h-[88svh] px-0 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex shrink-0 items-center gap-2 px-4 pb-2 pr-14 pt-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-tile text-fg-muted">
            <StickyNote className="size-3.5" strokeWidth={1.9} />
          </span>
          <SheetTitle className="text-[13px] font-semibold tracking-wide text-fg">
            备忘板
          </SheetTitle>
          <BoardTabs tab={tab} onChange={changeTab} />
        </div>
        <SheetDescription className="sr-only">
          记录支持 Markdown 的备忘录，并管理每日待办。
        </SheetDescription>
        <div className="min-h-0 flex-1">
          <BoardBody tab={tab} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
