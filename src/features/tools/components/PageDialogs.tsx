import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useI18n } from '@/lib/i18n'
import type { ToolPageData } from '@/types'
import { pageLabel } from '../model/labels'

interface PageDialogsProps {
  pages: ToolPageData[]
  activePage: ToolPageData
  activeIndex: number
  renameOpen: boolean
  renameValue: string
  onRenameOpenChange: (open: boolean) => void
  onRenameValueChange: (value: string) => void
  onApplyRename: () => void
  clearOpen: boolean
  onClearOpenChange: (open: boolean) => void
  onClear: () => void
  deleteTarget: ToolPageData | null
  onDeleteTargetChange: (page: ToolPageData | null) => void
  onDelete: (pageId: string) => void
}

export function PageDialogs({
  pages,
  activePage,
  activeIndex,
  renameOpen,
  renameValue,
  onRenameOpenChange,
  onRenameValueChange,
  onApplyRename,
  clearOpen,
  onClearOpenChange,
  onClear,
  deleteTarget,
  onDeleteTargetChange,
  onDelete,
}: PageDialogsProps) {
  const i18n = useI18n()
  const { t } = i18n
  const activeLabel = pageLabel(activePage, activeIndex, i18n)
  const deleteLabel = deleteTarget
    ? pageLabel(deleteTarget, pages.indexOf(deleteTarget), i18n)
    : ''
  return (
    <>
      <ConfirmDialog
        open={clearOpen}
        onOpenChange={onClearOpenChange}
        title={t('tools.clearTitle')}
        description={t('tools.clearDescription', { page: activeLabel })}
        confirmLabel={t('tools.clearConfirm')}
        onConfirm={onClear}
      />

      <Dialog open={renameOpen} onOpenChange={onRenameOpenChange}>
        <DialogContent className="max-w-sm p-5">
          <DialogHeader>
            <DialogTitle>{t('tools.renameTitle')}</DialogTitle>
            <DialogDescription>
              {t('tools.renameDescription', { page: activeLabel })}
            </DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            value={renameValue}
            maxLength={24}
            placeholder={activeLabel}
            onChange={(event) => onRenameValueChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                onApplyRename()
              }
            }}
          />
          <DialogFooter className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onRenameOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={onApplyRename}>{t('common.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) onDeleteTargetChange(null)
        }}
      >
        <DialogContent className="max-w-sm p-5">
          <DialogHeader>
            <DialogTitle>{t('tools.deleteTitle')}</DialogTitle>
            <DialogDescription>
              {t('tools.deleteDescription', { page: deleteLabel })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onDeleteTargetChange(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteTarget) onDelete(deleteTarget.id)
                onDeleteTargetChange(null)
              }}
            >
              {t('common.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
