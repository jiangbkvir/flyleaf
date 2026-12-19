export interface AdminNoteStyle {
  color?: string
  fontSize?: number
  x?: number
  y?: number
  rotation?: number
}

export interface AdminNote {
  id: string
  title: string
  body: string
  version: number
  createdAt: number
  updatedAt: number
  style?: AdminNoteStyle
}

export interface AdminNotesSnapshot {
  notes: AdminNote[]
  revision: number
}
