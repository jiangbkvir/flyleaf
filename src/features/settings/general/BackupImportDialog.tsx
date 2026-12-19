import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useI18n } from '@/lib/i18n'
import type { BackupFile } from '@/types'

export function BackupImportDialog({
  pending,
  siteCount,
  onOpenChange,
  onMerge,
  onReplace,
}: {
  pending: BackupFile | null
  siteCount: number
  onOpenChange: (open: boolean) => void
  onMerge: () => void
  onReplace: () => void
}) {
  const { t, formatDateTime } = useI18n()

  return (
    <Dialog open={Boolean(pending)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm p-6" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{t('settingsData.backupTitle')}</DialogTitle>
          <DialogDescription>
            {t('settingsData.backupDescription', {
              categories: pending?.sites.categories.length ?? 0,
              engines: pending?.engines.length ?? 0,
              pages: pending?.tools?.pages.length ?? 0,
              cards: Object.keys(pending?.tools?.cards ?? {}).length,
              date: pending ? formatDateTime(pending.exportedAt) : '',
            })}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-5 rounded-xl bg-tile px-3 py-2.5 text-[11px] leading-relaxed text-fg-muted">
          <p>{t('settingsData.coverDescription')}</p>
          {pending && pending.sites.categories.length < siteCount ? (
            <p className="mt-2 font-medium text-amber-500">
              {t('settingsData.coverWarning', {
                current: siteCount,
                backup: pending.sites.categories.length,
              })}
            </p>
          ) : null}
        </div>
        <div className="mt-5 flex flex-col gap-2">
          <Button size="sm" onClick={onMerge}>
            {t('settingsData.mergeImport')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-red-500 hover:text-red-500"
            onClick={onReplace}
          >
            {t('settingsData.replaceImport')}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
