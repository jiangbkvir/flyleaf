import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useI18n } from '@/lib/i18n'
import type { BookmarkCategoryImport } from '../hooks/use-data-management'

export function ChromeImportDialog({
  pending,
  onOpenChange,
  onImport,
  onDownloadJson,
}: {
  pending: BookmarkCategoryImport | null
  onOpenChange: (open: boolean) => void
  onImport: () => void
  onDownloadJson: () => void
}) {
  const { t } = useI18n()

  return (
    <Dialog open={Boolean(pending)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-6" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{t('settingsData.chromeTitle')}</DialogTitle>
          <DialogDescription>
            {t('settingsData.chromeDescription', {
              categories: pending?.categories.length ?? 0,
              links: pending?.totalLinks ?? 0,
            })}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 max-h-64 space-y-1.5 overflow-y-auto pr-1">
          {pending?.categories.map((category) => {
            const linkCount = category.groups.reduce(
              (total, group) => total + group.links.length,
              0,
            )
            return (
              <div
                key={category.id}
                className="flex items-center justify-between gap-3 rounded-lg bg-tile px-3 py-2"
              >
                <span className="truncate text-[12px] text-fg">{category.name}</span>
                <span className="shrink-0 text-[11px] text-fg-subtle">
                  {t('settingsData.groupSummary', {
                    groups: category.groups.length,
                    links: linkCount,
                  })}
                </span>
              </div>
            )
          })}
        </div>
        <div className="mt-5 flex flex-col gap-2">
          <Button size="sm" onClick={onImport}>
            {t('settingsData.mergeImport')}
          </Button>
          <Button variant="outline" size="sm" onClick={onDownloadJson}>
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
