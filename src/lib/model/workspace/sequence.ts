import type { ToolsData } from '@/types'

export type WorkspaceView = 'home' | 'tools'
export type WorkspaceDirection = 'previous' | 'next'

export type WorkspaceDestination =
  | { view: 'home' }
  | { view: 'tools'; pageIndex: number }

export function activeToolPageIndex(tools: Pick<ToolsData, 'pages' | 'activePageId'>) {
  if (tools.pages.length === 0) return -1
  return Math.max(
    0,
    tools.pages.findIndex((page) => page.id === tools.activePageId),
  )
}

export function moveWorkspace(
  view: WorkspaceView,
  activeIndex: number,
  pageCount: number,
  direction: WorkspaceDirection,
): WorkspaceDestination {
  if (pageCount <= 0) return { view: 'home' }
  const index = Math.min(Math.max(activeIndex, 0), pageCount - 1)

  if (direction === 'next') {
    return view === 'home'
      ? { view: 'tools', pageIndex: 0 }
      : index >= pageCount - 1
        ? { view: 'home' }
        : { view: 'tools', pageIndex: index + 1 }
  }

  return view === 'home'
    ? { view: 'tools', pageIndex: pageCount - 1 }
    : index <= 0
      ? { view: 'home' }
      : { view: 'tools', pageIndex: index - 1 }
}
