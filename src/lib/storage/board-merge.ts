import type { BoardData, MemoItem, TodoItem } from '@/types'
import {
  mergeKeyedList,
  pickRequired,
  sameValue,
} from './merge-utils'

function isBoardData(value: unknown): value is BoardData {
  if (!value || typeof value !== 'object') return false
  const board = value as Partial<BoardData>
  return (
    board.schemaVersion === 1 &&
    Array.isArray(board.memos) &&
    Array.isArray(board.todos)
  )
}

function mergeMemo(
  _base: MemoItem | undefined,
  current: MemoItem,
  incoming: MemoItem,
) {
  return current.updatedAt >= incoming.updatedAt ? current : incoming
}

function mergeTodo(
  base: TodoItem | undefined,
  current: TodoItem,
  incoming: TodoItem,
): TodoItem {
  return {
    ...current,
    text: pickRequired(base?.text, current.text, incoming.text),
    done: pickRequired(base?.done, current.done, incoming.done),
    completedAt: pickRequired(
      base?.completedAt,
      current.completedAt,
      incoming.completedAt,
    ),
    order: pickRequired(base?.order, current.order, incoming.order),
  }
}

function reindex<T extends { order: number }>(items: T[]) {
  return items.map((item, order) => ({ ...item, order }))
}

export function mergeBoardData(
  currentValue: unknown,
  incoming: BoardData,
  baseValue: unknown,
): BoardData {
  const current = isBoardData(currentValue) ? currentValue : null
  const base = isBoardData(baseValue) ? baseValue : undefined
  if (!current) return incoming

  const memos = mergeKeyedList(
    base?.memos,
    current.memos,
    incoming.memos,
    (memo) => memo.id,
    mergeMemo,
  ).sort(
    (left, right) =>
      left.order - right.order || left.createdAt - right.createdAt,
  )
  const todos = mergeKeyedList(
    base?.todos,
    current.todos,
    incoming.todos,
    (todo) => todo.id,
    mergeTodo,
  ).sort(
    (left, right) =>
      left.order - right.order || left.createdAt - right.createdAt,
  )

  if (
    sameValue(memos, current.memos) &&
    sameValue(todos, current.todos)
  ) {
    return current
  }
  return {
    schemaVersion: 1,
    memos: reindex(memos),
    todos: reindex(todos),
  }
}
