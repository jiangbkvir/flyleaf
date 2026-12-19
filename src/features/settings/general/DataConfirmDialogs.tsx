import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useI18n } from '@/lib/i18n'
import type { BackupFile } from '@/types'

export function DataConfirmDialogs({
  replaceTarget,
  currentCategoryCount,
  onReplaceOpenChange,
  onConfirmReplace,
  confirmReset,
  onResetOpenChange,
  onConfirmReset,
}: {
  replaceTarget: BackupFile | null
  currentCategoryCount: number
  onReplaceOpenChange: (open: boolean) => void
  onConfirmReplace: () => void
  confirmReset: boolean
  onResetOpenChange: (open: boolean) => void
  onConfirmReset: () => void
}) {
  const { t } = useI18n()

  return (
    <>
      <ConfirmDialog
        open={Boolean(replaceTarget)}
        onOpenChange={onReplaceOpenChange}
        title={t('settingsData.confirmReplaceTitle')}
        description={t('settingsData.confirmReplaceDescription', {
          current: currentCategoryCount,
          backup: replaceTarget?.sites.categories.length ?? 0,
        })}
        confirmLabel={t('settingsData.confirmCover')}
        onConfirm={onConfirmReplace}
      />
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={onResetOpenChange}
        title={t('settingsData.confirmResetTitle')}
        description={t('settingsData.confirmResetDescription')}
        confirmLabel={t('settingsData.confirmReset')}
        onConfirm={onConfirmReset}
      />
    </>
  )
}
