import { useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, LoaderCircle, Timer } from 'lucide-react'
import { useContainerWidth } from 'react-grid-layout'
import { Toaster } from 'sonner'
import { STATIC_MODE } from '@/lib/platform/runtime'
import { Header } from '@/features/header'
import {
  SettingsSheet,
  preloadSettingsSheet,
  type SettingsTab,
} from '@/features/settings'
import {
  WallpaperDialog,
  preloadWallpaperDialog,
} from '@/features/wallpaper'
import { AccountDialogs, preloadAccountDialog } from '@/features/account'
import { useApp } from '@/store/app-store'
import { LazyBoundary } from '@/components/async/LazyBoundary'
import { MotionIconButton } from '@/components/motion/MotionIconControl'
import { AddCardButton } from './components/AddWidgetMenu'
import { CardDialogs } from './components/CardDialogs'
import { MergePreview } from './components/MergePreview'
import { ToolEmptyState } from './components/ToolEmptyState'
import { ToolGrid } from './components/ToolGrid'
import { ToolPageSwitcher } from './components/ToolPageSwitcher'
import { useToolCards } from './hooks/use-tool-cards'
import { useToolDragMerge } from './hooks/use-tool-drag-merge'
import { useToolPages } from './hooks/use-tool-pages'
import { useDocumentMetadata, useI18n } from '@/lib/i18n'
import { workspaceTabTitle } from '@/lib/model/appearance/tab-title'
import type { WorkspaceDirection } from '@/lib/model/workspace/sequence'
import {
  resolveWorkspaceShortcuts,
  shortcutBindingParts,
} from '@/lib/model/workspace/shortcuts'
import type { ShortcutBinding } from '@/types'

function shortcutHint(
  t: ReturnType<typeof useI18n>['t'],
  binding: ShortcutBinding | null,
  fallback: string,
  key: 'toolsPage.previousWithShortcut' | 'toolsPage.nextWithShortcut',
) {
  if (!binding) return fallback
  return t(key, { shortcut: shortcutBindingParts(binding).join(' + ') })
}

function ToolsPageLoading() {
  const { t } = useI18n()
  return (
    <div
      className="flex min-h-svh items-center justify-center text-fg-subtle"
      role="status"
      aria-live="polite"
    >
      <LoaderCircle className="mr-2 size-4 animate-spin" />
      <span className="text-xs tracking-wide">{t('toolsPage.loading')}</span>
    </div>
  )
}

function ToolsPageContent({
  onGoHome,
  onNavigatePage,
}: {
  onGoHome?: () => void
  onNavigatePage?: (direction: WorkspaceDirection) => void
}) {
  const { t } = useI18n()
  const { settings } = useApp()
  const { width, containerRef, mounted } = useContainerWidth()
  const shortcuts = resolveWorkspaceShortcuts(settings.shortcuts)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('appearance')
  const [wallpaperOpen, setWallpaperOpen] = useState(false)
  const [settingsMounted, setSettingsMounted] = useState(false)
  const [wallpaperMounted, setWallpaperMounted] = useState(false)

  const {
    store,
    activePage,
    activeIndex,
    commitStore,
    updateActivePage,
    goToPage,
    addBlankPage,
    clearActivePage,
    duplicatePage,
    deletePage,
    renameActivePage,
  } = useToolPages()

  const cards = useToolCards({ commitStore, updateActivePage })
  const drag = useToolDragMerge({ activePage, commitStore })

  function openSettings(tab: SettingsTab) {
    setSettingsMounted(true)
    setSettingsTab(tab)
    setSettingsOpen(true)
  }

  function openWallpaper() {
    setWallpaperMounted(true)
    setWallpaperOpen(true)
  }

  return (
    <div className="relative isolate min-h-svh text-fg">
      <Header
        homeIcon
        onNavigateHome={onGoHome}
        extraAction={<AddCardButton onAdd={cards.handleAdd} />}
        onOpenSettings={() => openSettings('appearance')}
        onPrefetchAccount={preloadAccountDialog}
        onPrefetchSettings={preloadSettingsSheet}
      />

      {store.pages.length > 0 ? (
        <nav aria-label={t('toolsPage.navigation')}>
          <div className="fixed left-1 top-1/2 z-40 -translate-y-1/2 sm:left-4">
            <MotionIconButton
              aria-label={t('toolsPage.previous')}
              title={shortcutHint(
                t,
                shortcuts.previous,
                t('toolsPage.previous'),
                'toolsPage.previousWithShortcut',
              )}
              onClick={() => onNavigatePage?.('previous')}
              effect="tilt"
              className="flex size-9 items-center justify-center rounded-full border border-[var(--line)] bg-tile/80 text-fg-subtle shadow-lg backdrop-blur-md transition-colors hover:text-fg sm:size-10"
              icon={<ChevronLeft className="size-5" />}
            />
          </div>
          <div className="fixed right-1 top-1/2 z-40 -translate-y-1/2 sm:right-4">
            <MotionIconButton
              aria-label={t('toolsPage.next')}
              title={shortcutHint(
                t,
                shortcuts.next,
                t('toolsPage.next'),
                'toolsPage.nextWithShortcut',
              )}
              onClick={() => onNavigatePage?.('next')}
              effect="tilt"
              className="flex size-9 items-center justify-center rounded-full border border-[var(--line)] bg-tile/80 text-fg-subtle shadow-lg backdrop-blur-md transition-colors hover:text-fg sm:size-10"
              icon={<ChevronRight className="size-5" />}
            />
          </div>
        </nav>
      ) : null}

      <ToolPageSwitcher
        pages={store.pages}
        activePage={activePage}
        activeIndex={activeIndex}
        onGoTo={goToPage}
        onAddPage={addBlankPage}
        onDuplicatePage={duplicatePage}
        onRename={renameActivePage}
        onClear={clearActivePage}
        onDelete={deletePage}
      />

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-24 sm:px-6 md:pt-28">
        <div ref={containerRef} className="w-full">
          {activePage.layout.length === 0 ? (
            <ToolEmptyState onAdd={cards.handleAdd} />
          ) : mounted ? (
            <ToolGrid
              width={width}
              activePage={activePage}
              draggingId={drag.draggingId}
              onLayoutChange={drag.handleLayoutChange}
              onDragStart={drag.handleDragStart}
              onDrag={drag.handleDrag}
              onDragStop={drag.handleDragStop}
              onDelete={(item) => cards.handleDelete(item.i)}
              onDuplicate={cards.duplicateCard}
              onOpenSettings={cards.setWidgetSettingsId}
              onRenameCard={cards.openRenameCard}
              onRenameGroup={cards.openRenameGroup}
              onSetActive={cards.setGroupActive}
              onUngroup={cards.ungroupCard}
            />
          ) : null}
        </div>

        <footer className="mt-10 pb-4 text-center text-[10px] tracking-[0.18em] text-fg-subtle">
          <Timer className="mr-1 inline size-3" />
          {t('toolsPage.footer', { name: t('common.appName') })}
        </footer>
      </main>

      <MergePreview candidate={drag.mergePreview} />

      <CardDialogs
        store={store}
        groupDialog={cards.groupDialog}
        groupValue={cards.groupValue}
        onGroupOpenChange={(open) => {
          if (!open) cards.setGroupDialog(null)
        }}
        onGroupValueChange={cards.setGroupValue}
        cardDialog={cards.cardDialog}
        cardValue={cards.cardValue}
        onCardOpenChange={(open) => {
          if (!open) cards.setCardDialog(null)
        }}
        onCardValueChange={cards.setCardValue}
        widgetSettingsId={cards.widgetSettingsId}
        onWidgetSettingsOpenChange={(open) => {
          if (!open) cards.setWidgetSettingsId(null)
        }}
        onRenameCard={cards.renameCard}
      />

      {settingsMounted || settingsOpen ? (
        <LazyBoundary
          label={t('settings.title')}
          variant="dialog"
          resetKey={settingsOpen}
          onClose={() => {
            setSettingsOpen(false)
            setSettingsMounted(false)
          }}
        >
          <SettingsSheet
            open={settingsOpen}
            onOpenChange={setSettingsOpen}
            tab={settingsTab}
            onTabChange={setSettingsTab}
            onOpenWallpaper={openWallpaper}
            onPrefetchWallpaper={preloadWallpaperDialog}
          />
        </LazyBoundary>
      ) : null}
      {wallpaperMounted || wallpaperOpen ? (
        <LazyBoundary
          label={t('home.wallpaperLibrary')}
          variant="dialog"
          resetKey={wallpaperOpen}
          onClose={() => {
            setWallpaperOpen(false)
            setWallpaperMounted(false)
          }}
        >
          <WallpaperDialog open={wallpaperOpen} onOpenChange={setWallpaperOpen} />
        </LazyBoundary>
      ) : null}
      {STATIC_MODE ? null : <AccountDialogs />}

      {createPortal(
        <Toaster
          position="top-center"
          offset={18}
          toastOptions={{
            classNames: {
              toast: 'sonner-toast',
            },
          }}
        />,
        document.body,
      )}
    </div>
  )
}

export default function ToolsPage({
  onGoHome,
  onNavigatePage,
}: {
  onGoHome?: () => void
  onNavigatePage?: (direction: WorkspaceDirection) => void
}) {
  const { t } = useI18n()
  const { dataReady, settings } = useApp()
  useDocumentMetadata(
    workspaceTabTitle(settings.appearance.tabTitle, t('toolsPage.metaTitle')),
    t('toolsPage.metaDescription'),
  )
  return dataReady ? (
    <ToolsPageContent onGoHome={onGoHome} onNavigatePage={onNavigatePage} />
  ) : (
    <ToolsPageLoading />
  )
}
