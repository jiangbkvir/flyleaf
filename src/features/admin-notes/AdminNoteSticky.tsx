import type { CSSProperties } from 'react'
import {
  Flower2,
  Heart,
  Pencil,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react'
import type { AdminNote } from '@/types'
import { adminNoteVisual, type AdminNoteSticker } from './model/note-visual'

interface AdminNoteStickyProps {
  note: AdminNote
  index: number
  canManage: boolean
  onEdit: (note: AdminNote) => void
  onDelete: (note: AdminNote) => void
}

const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

function noteDate(note: AdminNote) {
  const date = new Date(note.createdAt)
  if (Number.isNaN(date.getTime())) return { label: '', iso: undefined }
  return { label: dateFormatter.format(date), iso: date.toISOString() }
}

function Sticker({ kind, rotation }: { kind: AdminNoteSticker; rotation: number }) {
  const Icon =
    kind === 'star'
      ? Star
      : kind === 'sparkles'
        ? Sparkles
        : kind === 'flower'
          ? Flower2
          : Heart
  return (
    <Icon
      className="size-7 drop-shadow-sm"
      style={{ rotate: `${rotation}deg` }}
      aria-hidden="true"
    />
  )
}

export function AdminNoteSticky({
  note,
  index,
  canManage,
  onEdit,
  onDelete,
}: AdminNoteStickyProps) {
  const visual = adminNoteVisual(note.id)
  const date = noteDate(note)
  const variables = {
    '--note-rotation': `${visual.rotation}deg`,
    '--note-mobile-rotation': `${visual.mobileRotation}deg`,
    '--note-offset': `${visual.offsetX}px`,
  } as CSSProperties

  return (
    <div
      className="mb-4 inline-block w-full break-inside-avoid align-top [transform:translateX(var(--note-offset))_rotate(var(--note-rotation))] max-sm:[transform:translateX(calc(var(--note-offset)*0.5))_rotate(var(--note-mobile-rotation))]"
      style={variables}
    >
      <div
        className="animate-stagger-item"
        style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
      >
        <article
          className="group relative rounded-[18px] px-4 pb-3 pt-6 shadow-[0_18px_34px_-24px_rgba(41,28,12,0.8)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_24px_42px_-24px_rgba(41,28,12,0.72)] focus-within:-translate-y-0.5 motion-reduce:transform-none"
          style={{
            backgroundColor: visual.paper,
            color: visual.ink,
            backgroundImage:
              'radial-gradient(circle at 18% 12%, rgba(255,255,255,0.2), transparent 36%), repeating-linear-gradient(0deg, rgba(255,255,255,0.12) 0 1px, transparent 1px 4px)',
          }}
        >
          <span
            aria-hidden="true"
            className="absolute -top-2 h-4 w-14 -translate-x-1/2 border border-white/30 shadow-[0_2px_4px_rgba(70,52,27,0.12)] backdrop-blur-[1px]"
            style={{
              left: `${visual.tapeLeft}%`,
              backgroundColor: visual.tape,
              rotate: `${visual.tapeRotation}deg`,
            }}
          />
          <span
            className="pointer-events-none absolute right-3 top-4 opacity-25"
            aria-hidden="true"
          >
            <Sticker kind={visual.sticker} rotation={visual.stickerRotation} />
          </span>

          <h3 className="break-words pr-8 text-sm font-semibold leading-5">
            {note.title}
          </h3>
          <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-6 opacity-90">
            {note.body}
          </p>

          <div className="mt-4 flex min-h-11 items-center gap-2 border-t border-black/10 pt-2">
            <p className="min-w-0 flex-1 text-[10px] font-medium tracking-wide opacity-65">
              管理员
              {date.label ? (
                <>
                  <span aria-hidden="true"> · </span>
                  <time dateTime={date.iso}>{date.label}</time>
                </>
              ) : null}
            </p>
            {canManage ? (
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  className="flex size-11 items-center justify-center rounded-full opacity-70 transition hover:bg-black/10 hover:opacity-100"
                  aria-label={`编辑留言「${note.title}」`}
                  onClick={() => onEdit(note)}
                >
                  <Pencil className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="flex size-11 items-center justify-center rounded-full text-red-800/80 opacity-70 transition hover:bg-red-900/10 hover:opacity-100"
                  aria-label={`删除留言「${note.title}」`}
                  onClick={() => onDelete(note)}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        </article>
      </div>
    </div>
  )
}
