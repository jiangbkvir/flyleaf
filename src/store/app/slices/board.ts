import { useCallback, type Dispatch, type SetStateAction } from 'react'
import {
  addMemo as addMemoToBoard,
  addTodo as addTodoToBoard,
  clearCompletedTodos as clearCompletedTodosFromBoard,
  deleteMemo as deleteMemoFromBoard,
  deleteTodo as deleteTodoFromBoard,
  moveMemo as moveMemoInBoard,
  moveTodo as moveTodoInBoard,
  toggleTodo as toggleTodoInBoard,
  updateMemo as updateMemoInBoard,
  updateTodoText as updateTodoTextInBoard,
} from '@/lib/model/board/board'
import { createId } from '@/lib/utils'
import type { BoardData } from '@/types'

export function useBoardSlice(setBoardState: Dispatch<SetStateAction<BoardData>>) {
  const addMemo = useCallback((content = '') => {
    const id = createId('memo')
    setBoardState((current) => addMemoToBoard(current, content, Date.now(), id))
    return id
  }, [setBoardState])

  const updateMemo = useCallback((id: string, content: string) => {
    setBoardState((current) => updateMemoInBoard(current, id, content))
  }, [setBoardState])

  const deleteMemo = useCallback((id: string) => {
    setBoardState((current) => deleteMemoFromBoard(current, id))
  }, [setBoardState])

  const moveMemo = useCallback((id: string, toIndex: number) => {
    setBoardState((current) => moveMemoInBoard(current, id, toIndex))
  }, [setBoardState])

  const addTodo = useCallback((text: string) => {
    setBoardState((current) => addTodoToBoard(current, text))
  }, [setBoardState])

  const toggleTodo = useCallback((id: string) => {
    setBoardState((current) => toggleTodoInBoard(current, id))
  }, [setBoardState])

  const updateTodoText = useCallback((id: string, text: string) => {
    setBoardState((current) => updateTodoTextInBoard(current, id, text))
  }, [setBoardState])

  const deleteTodo = useCallback((id: string) => {
    setBoardState((current) => deleteTodoFromBoard(current, id))
  }, [setBoardState])

  const moveTodo = useCallback((id: string, toIndex: number) => {
    setBoardState((current) => moveTodoInBoard(current, id, toIndex))
  }, [setBoardState])

  const clearCompletedTodos = useCallback(() => {
    setBoardState((current) => clearCompletedTodosFromBoard(current))
  }, [setBoardState])

  return {
    addMemo,
    updateMemo,
    deleteMemo,
    moveMemo,
    addTodo,
    toggleTodo,
    updateTodoText,
    deleteTodo,
    moveTodo,
    clearCompletedTodos,
  }
}
