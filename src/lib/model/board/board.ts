import type { BoardData, MemoItem, TodoItem } from '@/types'
import { translateCurrent } from '@/lib/i18n/current'
import { createId } from '@/lib/utils'

export const UNTITLED_MEMO = '无标题备忘录'
export const MEMO_TITLE_LIMIT = 60
export const MEMO_EXCERPT_LIMIT = 90

export function emptyBoard(): BoardData {
  return { schemaVersion: 1, memos: [], todos: [] }
}

function truncate(value: string, limit: number) {
  const text = value.trim()
  if (text.length <= limit) return text
  return `${text.slice(0, limit).trimEnd()}…`
}

function stripInline(value: string) {
  return value
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/<\/?[a-z][^>]*>/gi, ' ')
    .replace(/[*_~]{1,3}([^*_~]+)[*_~]{1,3}/g, '$1')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function stripBlockPrefix(value: string) {
  return value
    .replace(/^\s{0,3}#{1,6}\s+/, '')
    .replace(/^\s{0,3}>\s?/, '')
    .replace(/^\s{0,3}(?:[-*+]|\d+[.)])\s+/, '')
    .replace(/^\[[ xX]]\s+/, '')
    .trim()
}

function contentLines(content: string) {
  return content
    .replace(/```[\s\S]*?```/g, '\n')
    .split('\n')
    .map((line) => stripInline(stripBlockPrefix(line)))
    .filter((line) => Boolean(line) && !/^[-\s:]+$/.test(line))
}

export function memoTitle(
  content: string,
  untitled = translateCurrent('widgets.board.untitledMemo'),
) {
  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || /^```/.test(trimmed)) continue
    const heading = trimmed.match(/^#{1,6}\s+(.+)$/)
    const text = stripInline(heading ? heading[1] : stripBlockPrefix(trimmed))
    if (text) return truncate(text, MEMO_TITLE_LIMIT)
  }
  return untitled
}

export interface MemoExcerptLabels {
  untitled?: string
  blank?: string
  titleOnly?: string
}

export function memoExcerpt(
  content: string,
  labels: MemoExcerptLabels = {},
) {
  const untitled =
    labels.untitled ?? translateCurrent('widgets.board.untitledMemo')
  const blank = labels.blank ?? translateCurrent('widgets.board.blankMemo')
  const titleOnly =
    labels.titleOnly ?? translateCurrent('widgets.board.titleOnly')
  const lines = contentLines(content)
  const firstLine = content
    .split('\n')
    .map((line) => line.trim())
    .find(Boolean)
  if (firstLine && /^#{1,6}\s+/.test(firstLine)) lines.shift()
  const text = lines.join(' ')
  if (!text) {
    return memoTitle(content, untitled) === untitled ? blank : titleOnly
  }
  return truncate(text, MEMO_EXCERPT_LIMIT)
}

function reindexMemos(memos: MemoItem[]) {
  return memos.map((memo, order) => ({ ...memo, order }))
}

function reindexTodos(todos: TodoItem[]) {
  return todos.map((todo, order) => ({ ...todo, order }))
}

export function sortMemos(memos: MemoItem[]) {
  return [...memos].sort((a, b) => a.order - b.order)
}

export function allTodos(todos: TodoItem[]) {
  return [...todos].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt)
}

export function activeTodos(todos: TodoItem[]) {
  return todos.filter((todo) => !todo.done).sort((a, b) => a.order - b.order)
}

export function completedTodos(todos: TodoItem[]) {
  return todos
    .filter((todo) => todo.done)
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
}

export function addMemo(
  board: BoardData,
  content = '',
  now = Date.now(),
  id = createId('memo'),
): BoardData {
  const memo: MemoItem = {
    id,
    content,
    createdAt: now,
    updatedAt: now,
    order: 0,
  }
  return {
    ...board,
    memos: reindexMemos([memo, ...sortMemos(board.memos)]),
  }
}

export function updateMemo(
  board: BoardData,
  id: string,
  content: string,
  now = Date.now(),
): BoardData {
  return {
    ...board,
    memos: board.memos.map((memo) =>
      memo.id === id && memo.content !== content
        ? { ...memo, content, updatedAt: now }
        : memo,
    ),
  }
}

export function deleteMemo(board: BoardData, id: string): BoardData {
  return {
    ...board,
    memos: reindexMemos(sortMemos(board.memos.filter((memo) => memo.id !== id))),
  }
}

export function moveMemo(board: BoardData, id: string, toIndex: number): BoardData {
  const memos = sortMemos(board.memos)
  const from = memos.findIndex((memo) => memo.id === id)
  if (from < 0) return board
  const next = [...memos]
  const [moved] = next.splice(from, 1)
  next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, moved)
  return { ...board, memos: reindexMemos(next) }
}

export function addTodo(
  board: BoardData,
  text: string,
  now = Date.now(),
  id = createId('todo'),
): BoardData {
  const trimmed = text.trim()
  if (!trimmed) return board
  const nextOrder = board.todos.reduce((max, todo) => Math.max(max, todo.order), -1) + 1
  const todo: TodoItem = {
    id,
    text: trimmed,
    done: false,
    createdAt: now,
    order: nextOrder,
  }
  return { ...board, todos: [...board.todos, todo] }
}

export function toggleTodo(board: BoardData, id: string, now = Date.now()): BoardData {
  const target = board.todos.find((todo) => todo.id === id)
  if (!target) return board
  const next = board.todos.map((todo) =>
    todo.id === id
      ? todo.done
        ? { ...todo, done: false, completedAt: undefined }
        : { ...todo, done: true, completedAt: now }
      : todo,
  )
  return { ...board, todos: next }
}

export function updateTodoText(board: BoardData, id: string, text: string): BoardData {
  const trimmed = text.trim()
  if (!trimmed) return board
  return {
    ...board,
    todos: board.todos.map((todo) => (todo.id === id ? { ...todo, text: trimmed } : todo)),
  }
}

export function deleteTodo(board: BoardData, id: string): BoardData {
  const next = allTodos(board.todos).filter((todo) => todo.id !== id)
  return { ...board, todos: reindexTodos(next) }
}

export function moveTodo(board: BoardData, id: string, toIndex: number): BoardData {
  const ordered = allTodos(board.todos)
  const active = ordered.filter((todo) => !todo.done)
  const from = active.findIndex((todo) => todo.id === id)
  if (from < 0) return board
  const next = [...active]
  const [moved] = next.splice(from, 1)
  next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, moved)
  let cursor = 0
  const merged = ordered.map((todo) => (todo.done ? todo : next[cursor++]))
  return { ...board, todos: reindexTodos(merged) }
}

export function clearCompletedTodos(board: BoardData): BoardData {
  return {
    ...board,
    todos: reindexTodos(allTodos(board.todos).filter((todo) => !todo.done)),
  }
}
