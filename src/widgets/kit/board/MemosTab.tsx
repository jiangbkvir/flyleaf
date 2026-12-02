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
import { useApp } from '@/store/app-store'
import { cn } from '@/lib/utils'
import type { MemoItem } from '@/types'
import { MarkdownView } from './MarkdownView'

const MarkdownEditor = lazy(() => import('./MarkdownEditor'))

function formatTime(timestamp: number) {
  const date = new Date(timestamp)
  const now = new Date()
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  if (sameDay) {
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  }
  return date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })
}

function MemoRow({
  memo,
  active,
  onSelect,
}: {
  memo: MemoItem
  active: boolean
  onSelect: () => void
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
          {memoTitle(memo.content)}
        </span>
        <span className="mt-0.5 line-clamp-2 block text-[11px] leading-relaxed text-fg-subtle">
          {memoExcerpt(memo.content)}
        </span>
        <span className="mt-1 block text-[10px] text-fg-subtle/70">
          {formatTime(memo.updatedAt)}
        </span>
      </button>
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label="拖动排序"
        className="mt-2 mr-1 flex size-6 shrink-0 cursor-grab items-center justify-center rounded-lg text-fg-subtle opacity-0 transition hover:bg-tile hover:text-fg group-hover:opacity-100 active:cursor-grabbing"
      >
        <GripVertical className="size-3.5" />
      </button>
    </div>
  )
}

export function MemosTab() {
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
              {memos.length} 条备忘
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={startCreate}
              aria-label="新建备忘录"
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
                <p className="text-xs text-fg-subtle">还没有备忘录</p>
                <Button variant="secondary" size="sm" className="mt-3" onClick={startCreate}>
                  新建第一条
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
                aria-label="返回列表"
              >
                <ArrowLeft className="size-4" />
              </Button>
            )}
            <span className="truncate text-[10px] text-fg-subtle">
              更新于 {formatTime(selected.updatedAt)}
            </span>
            <div className="ml-auto flex items-center gap-0.5">
              {editing ? (
                <Button variant="secondary" size="sm" onClick={stopEdit}>
                  完成
                </Button>
              ) : (
                <Button variant="ghost" size="icon-sm" onClick={startEdit} aria-label="编辑备忘录">
                  <Pencil className="size-3.5" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setConfirmDelete(true)}
                aria-label="删除备忘录"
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
                      正在加载编辑器…
                    </div>
                  }
                >
                  <MarkdownEditor
                    key={selected.id}
                    value={draft}
                    className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-xl"
                    onChange={(markdown) => {
                      draftRef.current = markdown
                      setDraft(markdown)
                    }}
                    onSubmit={stopEdit}
                  />
                </Suspense>
                <p className="mt-2 shrink-0 text-[10px] text-fg-subtle/70">
                  即时渲染 · 自动保存 · ⌘/Ctrl + Enter 完成
                </p>
              </div>
            ) : (
              <>
                {selected.content.trimStart().startsWith('#') ? null : (
                  <h3 className="mb-2 truncate text-[15px] font-semibold text-fg">
                    {memoTitle(selected.content)}
                  </h3>
                )}
                <MarkdownView content={selected.content} />
              </>
            )}
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="删除这条备忘录？"
        description="删除后无法恢复，不会影响其他备忘录。"
        onConfirm={onDelete}
      />
    </div>
  )
}
