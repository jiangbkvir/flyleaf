import { useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Timer } from 'lucide-react'
import { useContainerWidth } from 'react-grid-layout'
import { Toaster } from 'sonner'
import { SITE } from '@/config/site'
import { STATIC_MODE } from '@/lib/platform/runtime'
import { Header } from '@/app/shell/Header'
import { SettingsSheet, type SettingsTab } from '@/features/settings'
import { WallpaperDialog } from '@/features/wallpaper'
import { AccountDialog, PendingDialog } from '@/features/account'
import { AddCardButton } from './components/AddWidgetMenu'
import { CardDialogs } from './components/CardDialogs'
import { MergePreview } from './components/MergePreview'
import { ToolEmptyState } from './components/ToolEmptyState'
import { ToolGrid } from './components/ToolGrid'
import { ToolPageSwitcher } from './components/ToolPageSwitcher'
import { useToolCards } from './hooks/use-tool-cards'
import { useToolDragMerge } from './hooks/use-tool-drag-merge'
import { useToolPages } from './hooks/use-tool-pages'

function ToolsPage() {
  const { width, containerRef, mounted } = useContainerWidth()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('appearance')
  const [wallpaperOpen, setWallpaperOpen] = useState(false)

  const {
    store,
    activePage,
    activeIndex,
    commitStore,
    updateActivePage,
    goToPage,
    stepPage,
    addBlankPage,
    clearActivePage,
    duplicatePage,
    deletePage,
    renameActivePage,
  } = useToolPages()

  const cards = useToolCards({ commitStore, updateActivePage })
  const drag = useToolDragMerge({ activePage, commitStore })

  function openSettings(tab: SettingsTab) {
    setSettingsTab(tab)
    setSettingsOpen(true)
  }

  return (
    <div className="relative isolate min-h-svh text-fg">
      <Header
        homeIcon
        extraAction={<AddCardButton onAdd={cards.handleAdd} />}
        onOpenSettings={() => openSettings('appearance')}
      />

      {store.pages.length > 1 ? (
        <nav aria-label="工具页切换">
          <button
            type="button"
            aria-label="上一页"
            title="上一页（←）"
            onClick={() => stepPage(-1)}
            className="fixed left-1 top-1/2 z-40 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--line)] bg-tile/80 text-fg-subtle shadow-lg backdrop-blur-md transition hover:text-fg sm:left-4 sm:size-10"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="下一页"
            title="下一页（→）"
            onClick={() => stepPage(1)}
            className="fixed right-1 top-1/2 z-40 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--line)] bg-tile/80 text-fg-subtle shadow-lg backdrop-blur-md transition hover:text-fg sm:right-4 sm:size-10"
          >
            <ChevronRight className="size-5" />
          </button>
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
          资讯来源：60s API（{SITE.name}） · 本地优先，数据只属于你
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

      <SettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        tab={settingsTab}
        onTabChange={setSettingsTab}
        onOpenWallpaper={() => setWallpaperOpen(true)}
      />
      <WallpaperDialog open={wallpaperOpen} onOpenChange={setWallpaperOpen} />
      {STATIC_MODE ? null : (
        <>
          <AccountDialog />
          <PendingDialog />
        </>
      )}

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

export default ToolsPage
