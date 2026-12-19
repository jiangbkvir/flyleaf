import { useEffect, useState, type ReactNode } from 'react'
import { DialogContent } from '@/components/ui/dialog'
import type { CreateAdminNoteInput } from '@/lib/api/admin-notes'
import { useI18n } from '@/lib/i18n'
import type { AdminNote } from '@/types'
import { AdminNoteBoard } from './AdminNoteBoard'
import { AdminNoteComposer } from './AdminNoteComposer'
import { AdminNoteDeleteDialog } from './AdminNoteDeleteDialog'
import { AdminNoteEditorDialog } from './AdminNoteEditorDialog'
import { AdminNotesHeader } from './AdminNotesHeader'
import type { BoardPoint } from './model/note-board'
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

export function AdminNotesDialog({
  open,
  accountKey,
  isAdmin,
}: AdminNotesDialogProps) {
  const { t } = useI18n()
  const feed = useAdminNotes({ open, accountKey, isAdmin })
  const [editor, setEditor] = useState<AdminNote | null>(null)
  const [deleting, setDeleting] = useState<AdminNote | null>(null)

  useEffect(() => {
    if (!open || !feed.canManage) {
      setEditor(null)
      setDeleting(null)
    }
  }, [feed.canManage, open])

  function openEditor(note: AdminNote) {
    feed.clearWriteError()
    setEditor(note)
  }

  async function createNote(input: CreateAdminNoteInput) {
    feed.clearWriteError()
    return feed.create(input)
  }

  async function save(input: { title: string; body: string }) {
    if (!editor) return false
    return feed.update(editor.id, {
      ...input,
      version: editor.version,
    })
  }

  async function confirmDelete() {
    if (!deleting) return false
    return feed.remove(deleting.id, deleting.version)
  }

  function moveNote(note: AdminNote, point: BoardPoint) {
    void feed.move(note.id, point, note.version)
  }

  let boardOverlay: ReactNode = null
  if (feed.phase === 'loading' && feed.notes.length === 0) {
    boardOverlay = <AdminNotesSkeleton />
  } else if (feed.phase === 'error' && feed.notes.length === 0) {
    boardOverlay = (
      <AdminNotesError
        message={feed.error ?? t('adminNotes.dialog.fallback')}
        onRetry={() => void feed.refresh()}
      />
    )
  } else if (feed.phase === 'ready' && feed.notes.length === 0) {
    boardOverlay = <AdminNotesEmpty canManage={feed.canManage} />
  }

  return (
    <>
      <DialogContent
        showClose={false}
        layer={90}
        className="max-h-[92svh] w-[calc(100vw-1.5rem)] max-w-[1120px] overflow-hidden rounded-[24px] border border-[#d9cfb8] bg-[#f3eee2] p-0 text-[#2d2a26] shadow-[0_30px_80px_-28px_rgba(37,27,10,0.55)]"
      >
        <div className="flex max-h-[92svh] flex-col overflow-hidden bg-[#f3eee2]">
          <AdminNotesHeader
            refreshing={feed.refreshing}
            lastFetchedAt={feed.lastFetchedAt}
            onRefresh={() => void feed.refresh()}
          />

          <div
            role="region"
            aria-label={t('adminNotes.dialog.content')}
            tabIndex={0}
            className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-3 outline-none sm:p-4"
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
                className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#c56b45]/25 bg-[#b6432e]/10 px-3 py-2 text-[11px] text-[#8f3424]"
              >
                <span className="flex-1">{feed.error}</span>
                <button
                  type="button"
                  className="min-h-9 rounded-lg px-2.5 font-medium underline underline-offset-4"
                  onClick={() => void feed.refresh()}
                >
                  {t('common.retry')}
                </button>
              </div>
            ) : null}

            <div
              className={
                feed.canManage
                  ? 'grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]'
                  : 'grid grid-cols-1'
              }
            >
              {feed.canManage ? (
                <AdminNoteComposer
                  canManage={feed.canManage}
                  pending={feed.pending}
                  offline={feed.offline}
                  error={editor || deleting ? null : feed.writeError}
                  onCreate={createNote}
                />
              ) : null}
              <AdminNoteBoard
                notes={feed.notes}
                canManage={feed.canManage}
                overlay={boardOverlay}
                onMove={feed.canManage ? moveNote : undefined}
                onEdit={openEditor}
                onDelete={(note) => {
                  feed.clearWriteError()
                  setDeleting(note)
                }}
              />
            </div>
          </div>
        </div>
      </DialogContent>

      {editor ? (
        <AdminNoteEditorDialog
          open
          note={editor}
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
