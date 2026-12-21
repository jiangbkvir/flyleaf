import {
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import type { AdminNote } from '@/types'
import {
  boardPointToPixels,
  moveBoardPoint,
  NOTE_MIN_HEIGHT,
  NOTE_WIDTH,
  noteShowsTitle,
  readableNoteInk,
  resolveNoteVisual,
  type BoardPoint,
} from './model/note-board'

interface AdminNoteStickyProps {
  note: AdminNote
  point: BoardPoint
  boardWidth: number
  boardHeight: number
  canManage: boolean
  zIndex: number
  onDragStart: (noteId: string) => void
  onDragEnd: (note: AdminNote, point: BoardPoint) => void
  onEdit: (note: AdminNote) => void
  onDelete: (note: AdminNote) => void
}

interface DragState {
  pointerId: number | undefined
  startClientX: number
  startClientY: number
  startPoint: BoardPoint
  latestPoint: BoardPoint
  moved: boolean
}

export function AdminNoteSticky({
  note,
  point,
  boardWidth,
  boardHeight,
  canManage,
  zIndex,
  onDragStart,
  onDragEnd,
  onEdit,
  onDelete,
}: AdminNoteStickyProps) {
  const { t } = useI18n()
  const dragRef = useRef<DragState | null>(null)
  const [dragging, setDragging] = useState(false)
  const [dragPoint, setDragPoint] = useState<BoardPoint | null>(null)
  const visual = resolveNoteVisual(note)
  const ink = readableNoteInk(visual.color)
  const titleVisible = noteShowsTitle(note, t('adminNotes.defaultTitle'))
  const activePoint = dragPoint ?? point
  const pixel = boardPointToPixels(activePoint, boardWidth, boardHeight)
  const style: CSSProperties = {
    fontFamily:
      "'Kaiti SC', 'STKaiti', 'KaiTi', 'LXGW WenKai Note', cursive",
    position: 'absolute',
    left: pixel.left,
    top: pixel.top,
    width: NOTE_WIDTH,
    minHeight: NOTE_MIN_HEIGHT,
    padding: '14px 14px 18px',
    borderRadius: 0,
    borderTopRightRadius: '18px 8px',
    backgroundColor: visual.color,
    color: ink,
    fontSize: visual.fontSize,
    lineHeight: 1.45,
    boxShadow: dragging
      ? '0 2px 4px rgba(0, 0, 0, 0.25), 0 18px 32px rgba(0, 0, 0, 0.32)'
      : '0 1px 1px rgba(0, 0, 0, 0.18), 0 4px 10px rgba(0, 0, 0, 0.16)',
    transform: `rotate(${visual.rotation}deg)`,
    zIndex: dragging ? 1000 : zIndex,
    cursor: dragging ? 'grabbing' : 'grab',
    touchAction: 'none',
    transition: dragging
      ? 'box-shadow 0.15s ease'
      : 'box-shadow 0.15s ease, transform 0.18s ease',
    willChange: 'transform',
  }

  function finishDrag(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    setDragging(false)
    setDragPoint(null)
    if (typeof event.pointerId === 'number') {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId)
      } catch {
        // Pointer capture may be unavailable in tests or older browsers.
      }
    }
    if (drag.moved) onDragEnd(note, drag.latestPoint)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (typeof event.button === 'number' && event.button !== 0) return
    if (
      event.target instanceof Element &&
      event.target.closest('[data-note-action]')
    ) {
      return
    }
    event.preventDefault()
    const startPoint = point
    dragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startPoint,
      latestPoint: startPoint,
      moved: false,
    }
    onDragStart(note.id)
    setDragging(true)
    setDragPoint(startPoint)
    if (typeof event.pointerId === 'number') {
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Pointer capture may be unavailable in tests or older browsers.
      }
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const deltaX = event.clientX - drag.startClientX
    const deltaY = event.clientY - drag.startClientY
    if (!drag.moved && Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1) return
    drag.moved = true
    const nextPoint = moveBoardPoint(
      drag.startPoint,
      deltaX,
      deltaY,
      boardWidth,
      boardHeight,
    )
    drag.latestPoint = nextPoint
    setDragPoint(nextPoint)
  }

  return (
    <article
      data-admin-note-id={note.id}
      data-note-dragging={dragging ? 'true' : undefined}
      className="group select-none whitespace-pre-wrap break-words outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#2f4332]"
      style={style}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onLostPointerCapture={finishDrag}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 size-0 border-b-[18px] border-l-[18px] border-b-black/[0.12] border-l-transparent"
      />
      {canManage ? (
        <div className="absolute right-1.5 top-1.5 z-10 flex items-center gap-0.5 rounded-full bg-black/10 p-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <button
            type="button"
            data-note-action
            className="flex size-7 items-center justify-center rounded-full text-current/80 transition hover:bg-black/15 hover:text-current"
            aria-label={t('adminNotes.sticky.editLabel', { title: note.title })}
            title={t('adminNotes.sticky.edit')}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation()
              onEdit(note)
            }}
          >
            <Pencil className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-note-action
            className="flex size-7 items-center justify-center rounded-full text-current/80 transition hover:bg-red-500/20 hover:text-current"
            aria-label={t('adminNotes.sticky.deleteLabel', {
              title: note.title,
            })}
            title={t('adminNotes.sticky.delete')}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation()
              onDelete(note)
            }}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}
      {titleVisible ? (
        <h3 className="admin-note-handwriting mb-1 break-words font-bold leading-[1.3]">
          {note.title}
        </h3>
      ) : null}
      <p className="admin-note-handwriting whitespace-pre-wrap break-words">
        {note.body}
      </p>
    </article>
  )
}
