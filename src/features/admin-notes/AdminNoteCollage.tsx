import type { AdminNote } from '@/types'
import { AdminNoteSticky } from './AdminNoteSticky'

export function AdminNoteCollage({
  notes,
  canManage,
  onEdit,
  onDelete,
}: {
  notes: AdminNote[]
  canManage: boolean
  onEdit: (note: AdminNote) => void
  onDelete: (note: AdminNote) => void
}) {
  return (
    <div
      role="region"
      aria-label="留言拼贴"
      className="columns-1 gap-4 [column-fill:_balance] sm:columns-2"
    >
      {notes.map((note, index) => (
        <AdminNoteSticky
          key={note.id}
          note={note}
          index={index}
          canManage={canManage}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}
