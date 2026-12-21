import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useI18n } from '@/lib/i18n'
import type { AdminNote } from '@/types'

interface AdminNoteEditorDialogProps {
  open: boolean
  note: AdminNote | null
  pending: boolean
  error: string | null
  conflict: boolean
  onOpenChange: (open: boolean) => void
  onSave: (input: { title: string; body: string }) => Promise<boolean>
}

export function AdminNoteEditorDialog({
  open,
  note,
  pending,
  error,
  conflict,
  onOpenChange,
  onSave,
}: AdminNoteEditorDialogProps) {
  const { t } = useI18n()
  const [title, setTitle] = useState(note?.title ?? '')
  const [body, setBody] = useState(note?.body ?? '')
  const [validation, setValidation] = useState<string | null>(null)
  const titleId = useId()
  const titleCountId = useId()
  const bodyId = useId()
  const bodyCountId = useId()

  async function submit() {
    if (!title.trim()) {
      setValidation(t('adminNotes.editor.titleRequired'))
      return
    }
    if (!body.trim()) {
      setValidation(t('adminNotes.editor.bodyRequired'))
      return
    }
    setValidation(null)
    if (await onSave({ title: title.trim(), body: body.trim() })) {
      onOpenChange(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next)
      }}
    >
      <DialogContent className="max-w-lg p-5" layer={100}>
        <DialogHeader>
          <DialogTitle>
            {note
              ? t('adminNotes.editor.editTitle')
              : t('adminNotes.editor.createTitle')}
          </DialogTitle>
          <DialogDescription>
            {t('adminNotes.editor.description')}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          <div className="block">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-fg">
              <label htmlFor={titleId}>{t('adminNotes.editor.title')}</label>
              <span
                id={titleCountId}
                className="text-[10px] font-normal tabular text-fg-subtle"
              >
                {title.length}/80
              </span>
            </div>
            <Input
              id={titleId}
              autoFocus
              value={title}
              maxLength={80}
              disabled={pending || conflict}
              aria-describedby={titleCountId}
              placeholder={t('adminNotes.editor.titlePlaceholder')}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>

          <div className="block">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-fg">
              <label htmlFor={bodyId}>{t('adminNotes.editor.body')}</label>
              <span
                id={bodyCountId}
                className="text-[10px] font-normal tabular text-fg-subtle"
              >
                {body.length}/4000
              </span>
            </div>
            <Textarea
              id={bodyId}
              value={body}
              rows={8}
              maxLength={4000}
              disabled={pending || conflict}
              aria-describedby={bodyCountId}
              placeholder={t('adminNotes.editor.bodyPlaceholder')}
              className="admin-note-handwriting min-h-44"
              onChange={(event) => setBody(event.target.value)}
            />
          </div>

          {validation || error ? (
            <p
              role="alert"
              className="rounded-xl border border-red-500/15 bg-red-500/[0.06] px-3 py-2 text-xs leading-5 text-red-600 dark:text-red-300"
            >
              {validation ?? error}
              {conflict ? ` ${t('adminNotes.editor.conflict')}` : ''}
            </p>
          ) : null}
        </div>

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
            disabled={pending || conflict}
            onClick={() => void submit()}
          >
            {pending
              ? t('adminNotes.editor.saving')
              : note
                ? t('adminNotes.editor.save')
                : t('adminNotes.editor.create')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
