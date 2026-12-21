import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  allBookmarkImportLinkIds,
  countSelectedBookmarkLinks,
} from '@/lib/model/bookmarks/bookmark-import-selection'
import { useI18n } from '@/lib/i18n'
import type { BookmarkCategoryImport } from '../hooks/use-data-management'
import { BookmarkImportTree } from './BookmarkImportTree'
import type { BookmarkCategory } from '@/types'

const EMPTY_CATEGORIES: BookmarkCategory[] = []

export function ChromeImportDialog({
  pending,
  selectedIds,
  onSelectionChange,
  onOpenChange,
  onImport,
  onDownloadJson,
}: {
  pending: BookmarkCategoryImport | null
  selectedIds: ReadonlySet<string>
  onSelectionChange: (next: Set<string>) => void
  onOpenChange: (open: boolean) => void
  onImport: () => void
  onDownloadJson: () => void
}) {
  const { t } = useI18n()
  const categories = pending?.categories ?? EMPTY_CATEGORIES
  const selectedCount = countSelectedBookmarkLinks(categories, selectedIds)
  const nothingSelected = Boolean(pending) && selectedCount === 0

  return (
    <Dialog open={Boolean(pending)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-6" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{t('settingsData.bookmarkSelectionTitle')}</DialogTitle>
          <DialogDescription>
            {t('settingsData.bookmarkSelectionDescription', {
              categories: categories.length,
              links: pending?.totalLinks ?? 0,
            })}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-[11px] text-fg-muted">
            {t('settingsData.selectedCount', { count: selectedCount })}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                onSelectionChange(allBookmarkImportLinkIds(categories))
              }
            >
              {t('settingsData.selectAll')}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={selectedCount === 0}
              onClick={() => onSelectionChange(new Set())}
            >
              {t('settingsData.deselectAll')}
            </Button>
          </div>
        </div>
        <BookmarkImportTree
          categories={categories}
          selectedIds={selectedIds}
          onSelectionChange={onSelectionChange}
        />
        {nothingSelected ? (
          <p className="mt-2 text-[11px] text-amber-500" role="status">
            {t('settingsData.nothingSelected')}
          </p>
        ) : null}
        <div className="mt-5 flex flex-col gap-2">
          <Button size="sm" disabled={nothingSelected} onClick={onImport}>
            {t('settingsData.mergeImport')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={nothingSelected}
            onClick={onDownloadJson}
          >
            <Download className="size-3.5" />
            {t('settingsData.downloadJson')}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
