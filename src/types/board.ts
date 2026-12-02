export interface MemoItem {
  id: string
  content: string
  createdAt: number
  updatedAt: number
  order: number
}

export interface TodoItem {
  id: string
  text: string
  done: boolean
  createdAt: number
  completedAt?: number
  order: number
}

export interface BoardData {
  schemaVersion: 1
  memos: MemoItem[]
  todos: TodoItem[]
}

export type BoardTab = 'memos' | 'todos'
