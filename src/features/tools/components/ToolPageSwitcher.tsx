import { useState } from 'react'
import {
  Check,
  ChevronDown,
  Copy,
  Layers2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import type { ToolPageData } from '@/types'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MotionIconButton } from '@/components/motion/MotionIconControl'
import { useI18n } from '@/lib/i18n'
import { pageLabel } from '../model/labels'
import { PageDialogs } from './PageDialogs'

interface ToolPageSwitcherProps {
  pages: ToolPageData[]
  activePage: ToolPageData
  activeIndex: number
  onGoTo: (pageId: string) => void
  onAddPage: () => void
  onDuplicatePage: () => void
  onRename: (title: string) => void
  onClear: () => void
  onDelete: (pageId: string) => void
}

export function ToolPageSwitcher({
  pages,
  activePage,
  activeIndex,
  onGoTo,
  onAddPage,
  onDuplicatePage,
  onRename,
  onClear,
  onDelete,
}: ToolPageSwitcherProps) {
  const i18n = useI18n()
  const { t } = i18n
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [clearOpen, setClearOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ToolPageData | null>(null)

  function openRename() {
    setRenameValue(activePage.title?.trim() ?? '')
    setRenameOpen(true)
  }

  function applyRename() {
    const title = renameValue.trim()
    onRename(title || '')
    setRenameOpen(false)
  }

  return (
    <>
      <div className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <MotionIconButton
              data-tool-page-switcher="true"
              data-tool-page-index={activeIndex}
              data-tool-page-count={pages.length}
              effect="nudge"
              className="flex h-8 min-w-0 items-center gap-1.5 rounded-full border border-[var(--line)] bg-tile/80 px-3 text-xs font-medium text-fg shadow-lg backdrop-blur-md transition-colors hover:bg-tile"
              icon={<Layers2 className="size-3.5 shrink-0 text-accent" />}
            >
              <span className="max-w-32 truncate">
                {pageLabel(activePage, activeIndex, i18n)}
              </span>
              <span className="shrink-0 text-[10px] tabular-nums text-fg-subtle">
                {activeIndex + 1}/{pages.length}
              </span>
              <ChevronDown className="size-3.5 shrink-0 text-fg-subtle" />
            </MotionIconButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="center" className="w-60">
            <div className="px-2 py-1.5 text-[11px] font-medium tracking-wide text-fg-subtle">
              {t('tools.pageMenu', { count: pages.length })}
            </div>
            {pages.map((page, index) => (
              <DropdownMenuItem
                key={page.id}
                onSelect={() => onGoTo(page.id)}
                className="gap-2"
              >
                <span className="flex size-4 shrink-0 items-center justify-center text-accent">
                  {page.id === activePage.id ? <Check className="size-3.5" /> : null}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {pageLabel(page, index, i18n)}
                </span>
                <span className="shrink-0 text-[10px] tabular-nums text-fg-subtle">
                  {index + 1}/{pages.length}
                </span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onAddPage}>
              <Plus className="size-3.5" />
              {t('tools.addPage')}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onDuplicatePage}>
              <Copy className="size-3.5" />
              {t('tools.duplicatePage')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={openRename}>
              <Pencil className="size-3.5" />
              {t('tools.renamePage')}
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => setClearOpen(true)}
              className="text-red-500 focus:text-red-500"
            >
              <Trash2 className="size-3.5" />
              {t('tools.clearPage')}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={pages.length <= 1}
              onSelect={() => setDeleteTarget(activePage)}
              className="text-red-500 focus:text-red-500 data-[disabled]:pointer-events-none data-[disabled]:opacity-40"
            >
              <Trash2 className="size-3.5" />
              {t('tools.deletePage')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <PageDialogs
        pages={pages}
        activePage={activePage}
        activeIndex={activeIndex}
        renameOpen={renameOpen}
        renameValue={renameValue}
        onRenameOpenChange={setRenameOpen}
        onRenameValueChange={setRenameValue}
        onApplyRename={applyRename}
        clearOpen={clearOpen}
        onClearOpenChange={setClearOpen}
        onClear={onClear}
        deleteTarget={deleteTarget}
        onDeleteTargetChange={setDeleteTarget}
        onDelete={onDelete}
      />
    </>
  )
}
