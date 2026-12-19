export interface AdminNote {
  id: string
  title: string
  body: string
  version: number
  createdAt: number
  updatedAt: number
}

export interface AdminNotesSnapshot {
  notes: AdminNote[]
  revision: number
}
