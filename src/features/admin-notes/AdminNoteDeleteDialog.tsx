import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useI18n } from '@/lib/i18n'
import type { AdminNote } from '@/types'
import { noteBodyExcerpt } from './model/note-board'

export function AdminNoteDeleteDialog({
  note,
  pending,
  error,
  onOpenChange,
  onConfirm,
}: {
  note: AdminNote | null
  pending: boolean
  error: string | null
  onOpenChange: (open: boolean) => void
  onConfirm: () => Promise<boolean>
}) {
  const { t } = useI18n()

  return (
    <Dialog
      open={note !== null}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next)
      }}
    >
      <DialogContent className="max-w-md p-5" layer={100}>
        <DialogHeader>
          <DialogTitle>{t('adminNotes.delete.title')}</DialogTitle>
          <DialogDescription>
            {t('adminNotes.delete.description', {
              body: note ? noteBodyExcerpt(note.body) : '',
            })}
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-500/15 bg-red-500/[0.06] px-3 py-2 text-xs leading-5 text-red-600 dark:text-red-300"
          >
            {error}
          </p>
        ) : null}
        <DialogFooter className="mt-5">
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={() => void onConfirm().then((removed) => {
              if (removed) onOpenChange(false)
            })}
          >
            {pending
              ? t('adminNotes.delete.deleting')
              : t('adminNotes.delete.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
