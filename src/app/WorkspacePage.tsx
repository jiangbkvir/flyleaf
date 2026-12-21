import { lazy, useCallback, useEffect, useState } from 'react'
import HomePage from './HomePage'
import { LazyBoundary } from '@/components/async/LazyBoundary'
import { useApp } from '@/store/app-store'
import { useI18n } from '@/lib/i18n'
import {
  activeToolPageIndex,
  moveWorkspace,
  type WorkspaceDirection,
  type WorkspaceView,
} from '@/lib/model/workspace/sequence'
import type { WorkspaceShortcutAction } from '@/types'
import { useWorkspaceShortcuts } from './shell/use-workspace-shortcuts'

function loadToolsPage() {
  return import('@/features/tools')
}

const ToolsPage = lazy(() =>
  loadToolsPage().then((module) => ({ default: module.ToolsPage })),
)

export function WorkspacePage({ initialView }: { initialView: WorkspaceView }) {
  const { tools, settings, setTools } = useApp()
  const { t } = useI18n()
  const [view, setView] = useState<WorkspaceView>(initialView)
  const [focusSearchRequest, setFocusSearchRequest] = useState(0)
  const [pendingToolPosition, setPendingToolPosition] = useState<
    'first' | 'last' | null
  >(null)

  useEffect(() => {
    if (!pendingToolPosition || tools.pages.length === 0) return
    const target =
      pendingToolPosition === 'first'
        ? tools.pages[0]
        : tools.pages[tools.pages.length - 1]
    setTools((current) =>
      target && current.activePageId !== target.id
        ? { ...current, activePageId: target.id }
        : current,
    )
    setPendingToolPosition(null)
  }, [pendingToolPosition, setTools, tools.pages])

  function showHome() {
    setView('home')
  }

  function showTools() {
    setView('tools')
  }

  const move = useCallback(
    (direction: WorkspaceDirection) => {
      if (view === 'home' && tools.pages.length === 0) {
        setPendingToolPosition(direction === 'next' ? 'first' : 'last')
        setView('tools')
        return
      }

      const destination = moveWorkspace(
        view,
        activeToolPageIndex(tools),
        tools.pages.length,
        direction,
      )
      if (destination.view === 'home') {
        setView('home')
        return
      }

      setTools((current) => {
        const page =
          current.pages[destination.pageIndex] ??
          (destination.pageIndex === 0 ? current.pages[0] : undefined)
        return page && current.activePageId !== page.id
          ? { ...current, activePageId: page.id }
          : current
      })
      setView('tools')
    },
    [setTools, tools, view],
  )

  const focusSearch = useCallback(() => {
    setView('home')
    setFocusSearchRequest((request) => request + 1)
  }, [])

  const consumeFocusSearch = useCallback(() => {
    setFocusSearchRequest(0)
  }, [])

  const handleShortcut = useCallback(
    (action: WorkspaceShortcutAction) => {
      if (action === 'focusSearch') {
        focusSearch()
      } else {
        move(action)
      }
    },
    [focusSearch, move],
  )

  useWorkspaceShortcuts({
    settings: settings.shortcuts,
    onAction: handleShortcut,
  })

  return view === 'tools' ? (
    <LazyBoundary label={t('routes.tools')} resetKey="tools">
      <ToolsPage
        onGoHome={showHome}
        onNavigatePage={(direction) => move(direction)}
      />
    </LazyBoundary>
  ) : (
    <HomePage
      onPrefetchTools={() => void loadToolsPage()}
      onOpenTools={showTools}
      focusSearchRequest={focusSearchRequest}
      onFocusSearchHandled={consumeFocusSearch}
    />
  )
}
