import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useI18n } from '@/lib/i18n'
import type { AdminNote } from '@/types'
import { AdminNoteSticky } from './AdminNoteSticky'
import { useBoardSize } from './hooks/use-board-size'
import {
  randomNotePlacement,
  resolveNotePoint,
  type BoardPoint,
} from './model/note-board'

interface AdminNoteBoardProps {
  notes: AdminNote[]
  canManage: boolean
  overlay?: ReactNode
  onMove?: (note: AdminNote, point: BoardPoint) => void
  onEdit: (note: AdminNote) => void
  onDelete: (note: AdminNote) => void
}

const BOARD_STYLE: CSSProperties = {
  backgroundColor: '#2f4332',
  backgroundImage:
    'radial-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px), radial-gradient(rgba(0, 0, 0, 0.18) 1px, transparent 1px), linear-gradient(180deg, #34503a 0%, #2a3c2c 100%)',
  backgroundSize: '24px 24px, 32px 32px, 100% 100%',
  backgroundPosition: '0 0, 16px 16px, 0 0',
  boxShadow: 'inset 0 0 60px rgba(0, 0, 0, 0.45)',
  userSelect: 'none',
}

const FRAME_STYLE: CSSProperties = {
  borderStyle: 'solid',
  borderImage:
    'linear-gradient(135deg, #c1996b 0%, #9b7647 60%, #6e4f2a 100%) 1',
  boxShadow: '0 12px 30px rgba(0, 0, 0, 0.18)',
}

export function AdminNoteBoard({
  notes,
  canManage,
  overlay,
  onMove,
  onEdit,
  onDelete,
}: AdminNoteBoardProps) {
  const { t } = useI18n()
  const boardRef = useRef<HTMLDivElement>(null)
  const size = useBoardSize(boardRef)
  const fallbackPointsRef = useRef(new Map<string, BoardPoint>())
  const [localPoints, setLocalPoints] = useState<
    Record<string, { version: number; point: BoardPoint }>
  >({})
  const [topNoteId, setTopNoteId] = useState<string | null>(null)

  function getFallbackPoint(noteId: string) {
    const existing = fallbackPointsRef.current.get(noteId)
    if (existing) return existing
    const placement = randomNotePlacement()
    const point = { x: placement.x, y: placement.y }
    fallbackPointsRef.current.set(noteId, point)
    return point
  }

  function getPoint(note: AdminNote) {
    const local = localPoints[note.id]
    if (local?.version === note.version) return local.point
    return resolveNotePoint(note, getFallbackPoint(note.id))
  }

  function handleDragEnd(note: AdminNote, point: BoardPoint) {
    setLocalPoints((current) => ({
      ...current,
      [note.id]: { version: note.version, point },
    }))
    setTopNoteId(null)
    if (canManage) onMove?.(note, point)
  }

  return (
    <section aria-label={t('adminNotes.board.label')} className="min-w-0">
      <div
        className="relative overflow-hidden rounded-[6px] border-[12px] sm:border-[14px]"
        style={FRAME_STYLE}
      >
        <div
          ref={boardRef}
          role="region"
          aria-label={t('adminNotes.board.regionLabel')}
          className="relative h-[min(640px,58svh)] min-h-[400px] overflow-hidden"
          style={BOARD_STYLE}
        >
          {overlay}
          {notes.map((note, index) => (
            <AdminNoteSticky
              key={note.id}
              note={note}
              point={getPoint(note)}
              boardWidth={size.width}
              boardHeight={size.height}
              canManage={canManage}
              zIndex={
                topNoteId === note.id
                  ? notes.length + index + 10
                  : notes.length - index
              }
              onDragStart={setTopNoteId}
              onDragEnd={handleDragEnd}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#6b6357]">
        <span>{t('adminNotes.board.count', { count: notes.length })}</span>
      </div>
    </section>
  )
}
