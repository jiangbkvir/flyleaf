import { useMemo, useState } from 'react'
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
import { Check, ChevronDown, GripVertical, List, ListFilter, Plus, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { activeTodos, allTodos, completedTodos } from '@/lib/model/board/board'
import { useI18n, type MessageTranslator } from '@/lib/i18n'
import { useApp } from '@/store/app-store'
import { STORAGE_KEYS } from '@/lib/storage/storage'
import { cn } from '@/lib/utils'
import type { TodoItem } from '@/types'
import { createMessageTranslator } from '@/widgets/i18n/meta'

type TodosView = 'split' | 'all'
const TODOS_VIEW_KEY = STORAGE_KEYS.todosView

function readTodosView(): TodosView {
  if (typeof window === 'undefined') return 'split'
  try {
    return window.localStorage.getItem(TODOS_VIEW_KEY) === 'all' ? 'all' : 'split'
  } catch {
    return 'split'
  }
}

function TodoRow({
  todo,
  onToggle,
  onDelete,
  onRename,
  draggable,
  t,
}: {
  todo: TodoItem
  onToggle: () => void
  onDelete: () => void
  onRename: (text: string) => void
  draggable: boolean
  t: MessageTranslator
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: todo.id, disabled: !draggable })
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(todo.text)

  function commit() {
    const next = draft.trim()
    if (next && next !== todo.text) onRename(next)
    else setDraft(todo.text)
    setEditing(false)
  }

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group flex items-center gap-2 rounded-xl px-2 py-1.5 transition-colors duration-200 hover:bg-tile/60',
        isDragging && 'z-10 bg-tile opacity-90 shadow-lg',
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-label={
          todo.done
            ? t('widgets.board.todos.markUndone')
            : t('widgets.board.todos.markDone')
        }
        className={cn(
          'flex size-[18px] shrink-0 items-center justify-center rounded-full border transition-all duration-300 active:scale-90',
          todo.done
            ? 'border-accent bg-accent text-accent-fg'
            : 'border-[color-mix(in_srgb,var(--fg)_26%,transparent)] hover:border-accent',
        )}
      >
        <Check
          className={cn(
            'size-3 transition-all duration-300',
            todo.done ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
          )}
          strokeWidth={3}
        />
      </button>

      {editing ? (
        <input
          autoFocus
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              commit()
            }
            if (event.key === 'Escape') {
              setDraft(todo.text)
              setEditing(false)
            }
          }}
          className="board-field min-w-0 flex-1 rounded-md bg-transparent text-[13px] text-fg outline-none"
        />
      ) : (
        <button
          type="button"
          onDoubleClick={() => {
            setDraft(todo.text)
            setEditing(true)
          }}
          className={cn(
            'min-w-0 flex-1 truncate text-left text-[13px] transition-colors',
            todo.done ? 'text-fg-subtle line-through' : 'text-fg',
          )}
          title={t('widgets.board.todos.renameHint')}
        >
          {todo.text}
        </button>
      )}

      {draggable ? (
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={t('widgets.board.todos.dragSort')}
          className="flex size-6 shrink-0 cursor-grab items-center justify-center rounded-lg text-fg-subtle opacity-0 transition hover:bg-tile hover:text-fg group-hover:opacity-100 active:cursor-grabbing"
        >
          <GripVertical className="size-3.5" />
        </button>
      ) : null}

      <button
        type="button"
        onClick={onDelete}
        aria-label={t('widgets.board.todos.delete')}
        className="flex size-6 shrink-0 items-center justify-center rounded-lg text-fg-subtle opacity-0 transition hover:bg-tile hover:text-red-400 group-hover:opacity-100"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  )
}

export function TodosTab({ translate }: { translate?: MessageTranslator }) {
  const { t: coreT } = useI18n()
  const fallbackTranslate = useMemo(
    () => createMessageTranslator(coreT),
    [coreT],
  )
  const t = translate ?? fallbackTranslate
  const { board, addTodo, toggleTodo, deleteTodo, moveTodo, updateTodoText, clearCompletedTodos } =
    useApp()
  const active = useMemo(() => activeTodos(board.todos), [board.todos])
  const completed = useMemo(() => completedTodos(board.todos), [board.todos])
  const all = useMemo(() => allTodos(board.todos), [board.todos])
  const [text, setText] = useState('')
  const [showDone, setShowDone] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [view, setView] = useState<TodosView>(readTodosView)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function submit() {
    const value = text.trim()
    if (!value) return
    addTodo(value)
    setText('')
  }

  function changeView(next: TodosView) {
    setView(next)
    try {
      window.localStorage.setItem(TODOS_VIEW_KEY, next)
    } catch {
      // Keep the in-memory state when storage is unavailable.
    }
  }

  function onDragEnd(event: DragEndEvent) {
    const { active: dragged, over } = event
    if (!over || dragged.id === over.id) return
    const toIndex = active.findIndex((todo) => todo.id === over.id)
    if (toIndex >= 0) moveTodo(String(dragged.id), toIndex)
  }

  const total = active.length + completed.length
  const progress = total === 0 ? 0 : Math.round((completed.length / total) * 100)

  return (
    <div className="flex h-full min-h-0 flex-col px-3 pb-3 pt-1">
      <div className="flex items-center gap-2">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              submit()
            }
          }}
          placeholder={t('widgets.board.todos.addPlaceholder')}
          className="board-field h-9 min-w-0 flex-1 rounded-xl bg-tile/70 px-3 text-[13px] text-fg outline-none transition placeholder:text-fg-subtle/70 focus:bg-tile"
        />
        <button
          type="button"
          onClick={submit}
          aria-label={t('widgets.board.todos.add')}
          className="accent-solid flex size-9 shrink-0 items-center justify-center rounded-xl transition active:scale-95"
        >
          <Plus className="size-4" />
        </button>
      </div>

      {total > 0 ? (
        <div className="mt-2 flex items-center gap-2">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-tile">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-[10px] tabular-nums text-fg-subtle">
            {completed.length}/{total}
          </span>
          <div className="flex items-center gap-0.5 rounded-full bg-tile/80 p-0.5">
            <button
              type="button"
              onClick={() => changeView('split')}
              aria-pressed={view === 'split'}
              title={t('widgets.board.todos.splitView')}
              className={cn(
                'flex size-5 items-center justify-center rounded-full transition-colors',
                view === 'split'
                  ? 'bg-accent text-accent-fg shadow-sm'
                  : 'text-fg-subtle hover:text-fg',
              )}
            >
              <ListFilter className="size-3" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => changeView('all')}
              aria-pressed={view === 'all'}
              title={t('widgets.board.todos.allView')}
              className={cn(
                'flex size-5 items-center justify-center rounded-full transition-colors',
                view === 'all'
                  ? 'bg-accent text-accent-fg shadow-sm'
                  : 'text-fg-subtle hover:text-fg',
              )}
            >
              <List className="size-3" strokeWidth={2} />
            </button>
          </div>
        </div>
      ) : null}

      <div className="no-scrollbar mt-2 min-h-0 flex-1 overflow-y-auto">
        {total === 0 ? (
          <div className="flex h-full min-h-[96px] items-center justify-center px-4 text-center text-xs text-fg-subtle">
            {t('widgets.board.todos.emptyAll')}
          </div>
        ) : view === 'all' ? (
          <div className="space-y-0.5">
            {all.map((todo) => (
              <TodoRow
                key={todo.id}
                todo={todo}
                draggable={false}
                onToggle={() => toggleTodo(todo.id)}
                onDelete={() => deleteTodo(todo.id)}
                onRename={(value) => updateTodoText(todo.id, value)}
                t={t}
              />
            ))}
            {completed.length > 0 ? (
              <div className="flex justify-end px-1 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="text-[10px] text-fg-subtle transition hover:text-red-400"
                >
                  {t('widgets.board.todos.clearCompletedCount', {
                    count: completed.length,
                  })}
                </button>
              </div>
            ) : null}
          </div>
        ) : active.length === 0 ? (
          <div className="flex h-full min-h-[96px] items-center justify-center px-4 text-center text-xs text-fg-subtle">
            {t('widgets.board.todos.emptyActive')}
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onDragEnd}
          >
            <SortableContext
              items={active.map((todo) => todo.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-0.5">
                {active.map((todo) => (
                  <TodoRow
                    key={todo.id}
                    todo={todo}
                    draggable
                    onToggle={() => toggleTodo(todo.id)}
                    onDelete={() => deleteTodo(todo.id)}
                    onRename={(value) => updateTodoText(todo.id, value)}
                    t={t}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        {view === 'split' && completed.length > 0 ? (
          <div className="mt-3">
            <div className="flex items-center gap-1 px-1">
              <button
                type="button"
                onClick={() => setShowDone((current) => !current)}
                className="flex items-center gap-1 text-[11px] text-fg-subtle transition hover:text-fg"
              >
                <ChevronDown
                  className={cn(
                    'size-3.5 transition-transform duration-300',
                    showDone ? 'rotate-0' : '-rotate-90',
                  )}
                />
                {t('widgets.board.todos.completed', {
                  count: completed.length,
                })}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="ml-auto text-[10px] text-fg-subtle transition hover:text-red-400"
              >
                {t('widgets.board.todos.clear')}
              </button>
            </div>
            {showDone ? (
              <div className="mt-1 space-y-0.5">
                {completed.map((todo) => (
                  <TodoRow
                    key={todo.id}
                    todo={todo}
                    draggable={false}
                    onToggle={() => toggleTodo(todo.id)}
                    onDelete={() => deleteTodo(todo.id)}
                    onRename={(value) => updateTodoText(todo.id, value)}
                    t={t}
                  />
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={t('widgets.board.todos.confirmTitle')}
        description={t('widgets.board.todos.confirmDescription', {
          count: completed.length,
        })}
        confirmLabel={t('widgets.board.todos.clear')}
        onConfirm={clearCompletedTodos}
      />
    </div>
  )
}
