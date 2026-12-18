import type { AdminNote, AdminNotesSnapshot } from '@/types'
import { requestJson } from './cloud'

export interface UpdateAdminNoteInput {
  title?: string
  body?: string
  version: number
}

export function getAdminNotes() {
  return requestJson<AdminNotesSnapshot>('/admin-notes')
}

export function createAdminNote(input: { title: string; body: string }) {
  return requestJson<{ note: AdminNote; revision: number }>('/admin-notes', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function updateAdminNote(id: string, input: UpdateAdminNoteInput) {
  return requestJson<{ note: AdminNote; revision: number }>(
    `/admin-notes/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  )
}

export function deleteAdminNote(id: string, version: number) {
  return requestJson<{ ok: true; revision: number }>(
    `/admin-notes/${encodeURIComponent(id)}?version=${encodeURIComponent(String(version))}`,
    { method: 'DELETE' },
  )
}
