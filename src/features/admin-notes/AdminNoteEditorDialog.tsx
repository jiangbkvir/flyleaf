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
  const [title, setTitle] = useState(note?.title ?? '')
  const [body, setBody] = useState(note?.body ?? '')
  const [validation, setValidation] = useState<string | null>(null)
  const titleId = useId()
  const titleCountId = useId()
  const bodyId = useId()
  const bodyCountId = useId()

  async function submit() {
    if (!title.trim()) {
      setValidation('请填写留言标题')
      return
    }
    if (!body.trim()) {
      setValidation('请填写留言正文')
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
          <DialogTitle>{note ? '编辑留言' : '新建留言'}</DialogTitle>
          <DialogDescription>
            标题最多 80 字，正文最多 4000 字；发布后所有访客都能看到。
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          <div className="block">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-fg">
              <label htmlFor={titleId}>标题</label>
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
              placeholder="例如：本周更新说明"
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>

          <div className="block">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-fg">
              <label htmlFor={bodyId}>正文</label>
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
              placeholder="写下公告、维护安排或想对大家说的话…"
              className="min-h-44"
              onChange={(event) => setBody(event.target.value)}
            />
          </div>

          {validation || error ? (
            <p
              role="alert"
              className="rounded-xl border border-red-500/15 bg-red-500/[0.06] px-3 py-2 text-xs leading-5 text-red-600 dark:text-red-300"
            >
              {validation ?? error}
              {conflict ? ' 请关闭弹窗并重新打开最新版本后再编辑。' : ''}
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
            取消
          </Button>
          <Button
            type="button"
            disabled={pending || conflict}
            onClick={() => void submit()}
          >
            {pending ? '保存中…' : note ? '保存修改' : '贴到留言板'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
