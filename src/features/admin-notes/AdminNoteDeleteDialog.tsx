import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { AdminNote } from '@/types'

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
  return (
    <Dialog
      open={note !== null}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next)
      }}
    >
      <DialogContent className="max-w-md p-5" layer={100}>
        <DialogHeader>
          <DialogTitle>删除这条留言？</DialogTitle>
          <DialogDescription>
            “{note?.title ?? ''}”会从所有访客的留言板中移除，此操作无法撤销。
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
            取消
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={() => void onConfirm().then((removed) => {
              if (removed) onOpenChange(false)
            })}
          >
            {pending ? '删除中…' : '确认删除'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
