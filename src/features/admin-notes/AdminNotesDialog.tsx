import { useEffect, useState } from 'react'
import { Megaphone, Plus, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { AdminNote } from '@/types'
import { AdminNoteCollage } from './AdminNoteCollage'
import { AdminNoteDeleteDialog } from './AdminNoteDeleteDialog'
import { AdminNoteEditorDialog } from './AdminNoteEditorDialog'
import {
  AdminNotesCacheNotice,
  AdminNotesEmpty,
  AdminNotesError,
  AdminNotesSkeleton,
} from './AdminNotesStates'
import { useAdminNotes } from './hooks/use-admin-notes'

interface AdminNotesDialogProps {
  open: boolean
  accountKey: string
  isAdmin: boolean
}

const CORK_STYLE = {
  backgroundColor: 'color-mix(in srgb, #937554 20%, var(--panel-strong))',
  backgroundImage:
    'radial-gradient(circle at 12% 18%, rgba(255,255,255,0.2), transparent 32%), radial-gradient(circle at 82% 74%, rgba(96,66,34,0.12), transparent 30%), repeating-linear-gradient(92deg, rgba(91,63,31,0.035) 0 1px, transparent 1px 7px), repeating-linear-gradient(2deg, rgba(255,255,255,0.045) 0 1px, transparent 1px 6px)',
}

export function AdminNotesDialog({
  open,
  accountKey,
  isAdmin,
}: AdminNotesDialogProps) {
  const feed = useAdminNotes({ open, accountKey, isAdmin })
  const [editor, setEditor] = useState<{ note: AdminNote | null } | null>(null)
  const [deleting, setDeleting] = useState<AdminNote | null>(null)

  useEffect(() => {
    if (!open || !feed.canManage) {
      setEditor(null)
      setDeleting(null)
    }
  }, [feed.canManage, open])

  function openEditor(note: AdminNote | null) {
    feed.clearWriteError()
    setEditor({ note })
  }

  async function save(input: { title: string; body: string }) {
    if (!editor) return false
    if (editor.note) {
      return feed.update(editor.note.id, {
        ...input,
        version: editor.note.version,
      })
    }
    return feed.create(input)
  }

  async function confirmDelete() {
    if (!deleting) return false
    return feed.remove(deleting.id, deleting.version)
  }

  return (
    <>
      <DialogContent
        className="max-h-[88svh] max-w-4xl overflow-hidden p-0"
        layer={90}
      >
        <div className="flex max-h-[88svh] min-h-[min(72svh,36rem)] flex-col overflow-hidden">
          <header className="relative shrink-0 overflow-hidden border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--panel-strong)_88%,transparent)] px-4 pb-4 pt-5 pr-14 sm:px-6 sm:pr-16">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -top-14 size-40 rounded-full bg-accent/15 blur-3xl"
            />
            <div className="relative flex flex-wrap items-start gap-3">
              <span className="accent-soft flex size-10 shrink-0 items-center justify-center rounded-[13px]">
                <Megaphone className="size-5" aria-hidden="true" />
              </span>
              <DialogHeader className="min-w-48 flex-1">
                <DialogTitle>管理员留言板</DialogTitle>
                <DialogDescription>
                  公告与留言 · 所有人可见
                  {feed.lastFetchedAt ? (
                    <span className="ml-1 opacity-75">
                      · 最近更新{' '}
                      {new Intl.DateTimeFormat('zh-CN', {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false,
                      }).format(new Date(feed.lastFetchedAt))}
                    </span>
                  ) : null}
                </DialogDescription>
              </DialogHeader>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={feed.refreshing ? '正在刷新留言' : '刷新留言'}
                  disabled={feed.refreshing}
                  onClick={() => void feed.refresh()}
                >
                  <RefreshCw
                    className={`size-4 ${feed.refreshing ? 'animate-spin motion-reduce:animate-none' : ''}`}
                  />
                </Button>
                {feed.canManage ? (
                  <Button
                    type="button"
                    className="h-10 px-4"
                    disabled={feed.offline}
                    title={feed.offline ? '离线时无法发布留言' : undefined}
                    onClick={() => openEditor(null)}
                  >
                    <Plus className="size-4" />
                    新建留言
                  </Button>
                ) : null}
              </div>
            </div>
          </header>

          <div
            className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-3 pb-5 pt-4 outline-none sm:px-5"
            style={CORK_STYLE}
            role="region"
            aria-label="留言内容"
            tabIndex={0}
          >
            {feed.notes.length > 0 ? (
              <AdminNotesCacheNotice
                offline={feed.offline}
                stale={feed.stale}
                lastFetchedAt={feed.lastFetchedAt}
                refreshing={feed.refreshing}
                onRetry={() => void feed.refresh()}
              />
            ) : null}
            {feed.error && feed.notes.length > 0 ? (
              <div
                role="alert"
                className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-red-500/20 bg-red-50/90 px-3 py-2 text-[11px] text-red-800 dark:bg-red-950/70 dark:text-red-200"
              >
                <span className="flex-1">{feed.error}</span>
                <button
                  type="button"
                  className="min-h-9 rounded-lg px-2.5 font-medium underline underline-offset-4"
                  onClick={() => void feed.refresh()}
                >
                  重试
                </button>
              </div>
            ) : null}

            {feed.phase === 'loading' && feed.notes.length === 0 ? (
              <AdminNotesSkeleton />
            ) : null}
            {feed.phase === 'error' && feed.notes.length === 0 ? (
              <AdminNotesError
                message={feed.error ?? '请检查网络后重试'}
                onRetry={() => void feed.refresh()}
              />
            ) : null}
            {feed.phase === 'ready' && feed.notes.length === 0 ? (
              <AdminNotesEmpty
                canManage={feed.canManage}
                onCreate={() => openEditor(null)}
              />
            ) : null}
            {feed.notes.length > 0 ? (
              <AdminNoteCollage
                notes={feed.notes}
                canManage={feed.canManage}
                onEdit={(note) => openEditor(note)}
                onDelete={(note) => {
                  feed.clearWriteError()
                  setDeleting(note)
                }}
              />
            ) : null}
          </div>
        </div>
      </DialogContent>

      {editor ? (
        <AdminNoteEditorDialog
          open
          note={editor.note}
          pending={feed.pending}
          error={feed.writeError}
          conflict={feed.conflict}
          onOpenChange={(next) => {
            if (!next) {
              setEditor(null)
              feed.clearWriteError()
            }
          }}
          onSave={save}
        />
      ) : null}

      <AdminNoteDeleteDialog
        note={deleting}
        pending={feed.pending}
        error={feed.writeError}
        onOpenChange={(next) => {
          if (!next) {
            setDeleting(null)
            feed.clearWriteError()
          }
        }}
        onConfirm={confirmDelete}
      />
    </>
  )
}
