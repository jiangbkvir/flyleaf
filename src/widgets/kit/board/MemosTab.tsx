import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowLeft, GripVertical, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { memoExcerpt, memoTitle, sortMemos } from '@/lib/model/board/board'
import { useI18n, type MessageTranslator } from '@/lib/i18n'
import { useApp } from '@/store/app-store'
import { cn } from '@/lib/utils'
import type { MemoItem } from '@/types'
import { createMessageTranslator } from '@/widgets/i18n/meta'
import { MarkdownView } from './MarkdownView'

const MarkdownEditor = lazy(() => import('./MarkdownEditor'))

function formatTime(
  timestamp: number,
  formatters: Pick<ReturnType<typeof useI18n>, 'formatDate' | 'formatTime'>,
) {
  const date = new Date(timestamp)
  const now = new Date()
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  if (sameDay) {
    return formatters.formatTime(date, { hour: '2-digit', minute: '2-digit' })
  }
  return formatters.formatDate(date, { month: 'numeric', day: 'numeric' })
}

function MemoRow({
  memo,
  active,
  onSelect,
  timeLabel,
  dragSortLabel,
  titleLabels,
}: {
  memo: MemoItem
  active: boolean
  onSelect: () => void
  timeLabel: string
  dragSortLabel: string
  titleLabels: {
    untitled: string
    blank: string
    titleOnly: string
  }
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: memo.id })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group flex items-start rounded-xl transition-colors duration-200',
        active ? 'bg-tile' : 'hover:bg-tile/60',
        isDragging && 'z-10 bg-tile opacity-90 shadow-lg',
      )}
    >
      <button type="button" onClick={onSelect} className="min-w-0 flex-1 px-3 py-2 text-left">
        <span
          className={cn(
            'block truncate text-[13px] font-medium',
            active ? 'text-fg' : 'text-fg-muted',
          )}
        >
          {memoTitle(memo.content, titleLabels.untitled)}
        </span>
        <span className="mt-0.5 line-clamp-2 block text-[11px] leading-relaxed text-fg-subtle">
          {memoExcerpt(memo.content, titleLabels)}
        </span>
        <span className="mt-1 block text-[10px] text-fg-subtle/70">
          {timeLabel}
        </span>
      </button>
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={dragSortLabel}
        className="mt-2 mr-1 flex size-6 shrink-0 cursor-grab items-center justify-center rounded-lg text-fg-subtle opacity-0 transition hover:bg-tile hover:text-fg group-hover:opacity-100 active:cursor-grabbing"
      >
        <GripVertical className="size-3.5" />
      </button>
    </div>
  )
}

export function MemosTab({ translate }: { translate?: MessageTranslator }) {
  const i18n = useI18n()
  const fallbackTranslate = useMemo(
    () => createMessageTranslator(i18n.t),
    [i18n.t],
  )
  const t = translate ?? fallbackTranslate
  const { board, addMemo, updateMemo, deleteMemo, moveMemo } = useApp()
  const memos = useMemo(() => sortMemos(board.memos), [board.memos])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [wide, setWide] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const draftRef = useRef('')

  const selected = memos.find((memo) => memo.id === selectedId) ?? null
  const titleLabels = useMemo(
    () => ({
      untitled: t('widgets.board.untitledMemo'),
      blank: t('widgets.board.blankMemo'),
      titleOnly: t('widgets.board.titleOnly'),
    }),
    [t],
  )

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  useEffect(() => {
    if (!wide) return
    if (selectedId && memos.some((memo) => memo.id === selectedId)) return
    setSelectedId(memos[0]?.id ?? null)
  }, [wide, memos, selectedId])

  useEffect(() => {
    const element = rootRef.current
    if (!element) return
    const observer = new ResizeObserver(() => {
      setWide(element.clientWidth >= 560)
    })
    observer.observe(element)
    setWide(element.clientWidth >= 560)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!editing || !selectedId) return
    const timer = window.setTimeout(() => updateMemo(selectedId, draft), 500)
    return () => window.clearTimeout(timer)
  }, [draft, editing, selectedId, updateMemo])

  function flush() {
    if (editing && selectedId) updateMemo(selectedId, draftRef.current)
  }

  function selectMemo(id: string) {
    if (id === selectedId) return
    flush()
    setSelectedId(id)
    setEditing(false)
  }

  function startCreate() {
    flush()
    const id = addMemo('')
    setSelectedId(id)
    draftRef.current = ''
    setDraft('')
    setEditing(true)
  }

  function startEdit() {
    if (!selected) return
    draftRef.current = selected.content
    setDraft(selected.content)
    setEditing(true)
  }

  function stopEdit() {
    flush()
    setEditing(false)
  }

  function onDelete() {
    if (!selected) return
    deleteMemo(selected.id)
    setEditing(false)
    const next = memos.find((memo) => memo.id !== selected.id)
    setSelectedId(next?.id ?? null)
  }

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const toIndex = memos.findIndex((memo) => memo.id === over.id)
    if (toIndex >= 0) moveMemo(String(active.id), toIndex)
  }

  return (
    <div ref={rootRef} className="flex h-full min-h-0">
      {wide || !selected ? (
        <div
          className={cn(
            'flex min-h-0 flex-col',
            wide ? 'w-[228px] shrink-0 border-r border-[var(--panel-border)]' : 'w-full',
          )}
        >
          <div className="flex items-center justify-between py-1.5 pl-3 pr-2">
            <span className="text-[10px] uppercase tracking-[0.18em] text-fg-subtle">
              {t('widgets.board.memos.count', { count: memos.length })}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={startCreate}
              aria-label={t('widgets.board.memos.create')}
            >
              <Plus className="size-4" />
            </Button>
          </div>
          <div
            className={cn(
              'no-scrollbar min-h-0 flex-1 overflow-y-auto px-1.5 pb-2',
              memos.length === 0 && 'flex items-center justify-center',
            )}
          >
            {memos.length === 0 ? (
              <div className="px-4 text-center">
                <p className="text-xs text-fg-subtle">{t('widgets.board.memos.empty')}</p>
                <Button variant="secondary" size="sm" className="mt-3" onClick={startCreate}>
                  {t('widgets.board.memos.createFirst')}
                </Button>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={onDragEnd}
              >
                <SortableContext
                  items={memos.map((memo) => memo.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-0.5">
                    {memos.map((memo) => (
                      <MemoRow
                        key={memo.id}
                        memo={memo}
                        active={memo.id === selectedId}
                        onSelect={() => selectMemo(memo.id)}
                        timeLabel={formatTime(memo.updatedAt, i18n)}
                        dragSortLabel={t('widgets.board.memos.dragSort')}
                        titleLabels={titleLabels}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </div>
      ) : null}

      {selected ? (
        <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', !wide && 'w-full')}>
          <div className="flex items-center gap-1 px-2 py-1.5">
            {wide ? null : (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  flush()
                  setEditing(false)
                  setSelectedId(null)
                }}
                aria-label={t('widgets.board.memos.backToList')}
              >
                <ArrowLeft className="size-4" />
              </Button>
            )}
            <span className="truncate text-[10px] text-fg-subtle">
              {t('widgets.board.memos.updatedAt', {
                time: formatTime(selected.updatedAt, i18n),
              })}
            </span>
            <div className="ml-auto flex items-center gap-0.5">
              {editing ? (
                <Button variant="secondary" size="sm" onClick={stopEdit}>
                  {t('widgets.board.memos.done')}
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={startEdit}
                  aria-label={t('widgets.board.memos.edit')}
                >
                  <Pencil className="size-3.5" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setConfirmDelete(true)}
                aria-label={t('widgets.board.memos.delete')}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            {editing ? (
              <div className="flex h-full min-h-0 flex-col">
                <Suspense
                  fallback={
                    <div className="flex min-h-0 flex-1 items-center justify-center gap-2 text-[11px] text-fg-subtle">
                      <Loader2 className="size-3.5 animate-spin" />
                      {t('widgets.board.memos.loadingEditor')}
                    </div>
                  }
                >
                  <MarkdownEditor
                    key={selected.id}
                    value={draft}
                    translate={t}
                    className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-xl"
                    onChange={(markdown) => {
                      draftRef.current = markdown
                      setDraft(markdown)
                    }}
                    onSubmit={stopEdit}
                  />
                </Suspense>
                <p className="mt-2 shrink-0 text-[10px] text-fg-subtle/70">
                  {t('widgets.board.memos.hint')}
                </p>
              </div>
            ) : (
              <>
                {selected.content.trimStart().startsWith('#') ? null : (
                  <h3 className="mb-2 truncate text-[15px] font-semibold text-fg">
                    {memoTitle(selected.content, titleLabels.untitled)}
                  </h3>
                )}
                <MarkdownView content={selected.content} translate={t} />
              </>
            )}
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t('widgets.board.memos.deleteTitle')}
        description={t('widgets.board.memos.deleteDescription')}
        onConfirm={onDelete}
      />
    </div>
  )
}
