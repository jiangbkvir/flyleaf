import { describe, expect, it } from 'vitest'
import {
  MEMO_EXCERPT_LIMIT,
  MEMO_TITLE_LIMIT,
  UNTITLED_MEMO,
  activeTodos,
  addMemo,
  addTodo,
  allTodos,
  clearCompletedTodos,
  completedTodos,
  deleteMemo,
  deleteTodo,
  emptyBoard,
  memoExcerpt,
  memoTitle,
  moveMemo,
  moveTodo,
  sortMemos,
  toggleTodo,
  updateMemo,
  updateTodoText,
} from '@/lib/model/board/board'

describe('备忘录', () => {
  it('创建后置于列表首位并重新编号', () => {
    const first = addMemo(emptyBoard(), '第一条', 100, 'memo-a')
    const second = addMemo(first, '第二条', 200, 'memo-b')

    expect(sortMemos(second.memos).map((memo) => memo.id)).toEqual(['memo-b', 'memo-a'])
    expect(sortMemos(second.memos).map((memo) => memo.order)).toEqual([0, 1])
  })

  it('更新内容时刷新时间，删除后重新编号', () => {
    const board = addMemo(addMemo(emptyBoard(), 'a', 1, 'memo-a'), 'b', 2, 'memo-b')
    const updated = updateMemo(board, 'memo-a', '新的内容', 3)

    expect(updated.memos.find((memo) => memo.id === 'memo-a')).toMatchObject({
      content: '新的内容',
      updatedAt: 3,
    })

    const removed = deleteMemo(updated, 'memo-b')
    expect(removed.memos.map((memo) => memo.id)).toEqual(['memo-a'])
    expect(removed.memos[0].order).toBe(0)
  })

  it('按顺序移动备忘录', () => {
    const board = addMemo(addMemo(addMemo(emptyBoard(), 'a', 1, 'memo-a'), 'b', 2, 'memo-b'), 'c', 3, 'memo-c')
    const moved = moveMemo(board, 'memo-a', 2)

    expect(sortMemos(moved.memos).map((memo) => memo.id)).toEqual([
      'memo-c',
      'memo-b',
      'memo-a',
    ])
  })

  it('标题优先取首个标题行或有效文本，图片内容视为无标题', () => {
    expect(memoTitle('# 今日计划\n\n内容')).toBe('今日计划')
    expect(memoTitle('- 第一项\n- 第二项')).toBe('第一项')
    expect(memoTitle('![图片](https://example.com/a.png)')).toBe(UNTITLED_MEMO)
    expect(memoTitle('   \n\n')).toBe(UNTITLED_MEMO)
  })

  it('标题和摘要按长度截断', () => {
    const long = '很长的内容'.repeat(40)
    const title = memoTitle(long)
    const excerpt = memoExcerpt(long)

    expect(title.length).toBe(MEMO_TITLE_LIMIT + 1)
    expect(title.endsWith('…')).toBe(true)
    expect(excerpt.length).toBe(MEMO_EXCERPT_LIMIT + 1)
    expect(excerpt.endsWith('…')).toBe(true)
  })

  it('空白备忘录给出兜底文案', () => {
    expect(memoExcerpt('   ')).toBe('空白备忘录')
  })

  it('只有标题时摘要显示仅标题', () => {
    expect(memoExcerpt('# 今日计划')).toBe('仅标题')
    expect(memoExcerpt('## 今日计划\n\n')).toBe('仅标题')
  })

  it('表格内容不把分隔线和竖线带进摘要', () => {
    expect(memoExcerpt('# 数据\n\n| 名称 | 数量 |\n| --- | --- |\n| 苹果 | 3 |')).toBe(
      '名称 数量 苹果 3',
    )
  })
})

describe('待办', () => {
  it('忽略空白文本，新增待办按顺序排列', () => {
    const board = addTodo(emptyBoard(), '   ')
    expect(board).toEqual(emptyBoard())

    const withItems = addTodo(addTodo(board, '第一件', 1, 'todo-a'), '第二件', 2, 'todo-b')
    expect(activeTodos(withItems.todos).map((todo) => todo.id)).toEqual(['todo-a', 'todo-b'])
  })

  it('完成后记录时间并进入已完成列表，可再次取消', () => {
    const board = addTodo(emptyBoard(), '写代码', 1, 'todo-a')
    const done = toggleTodo(board, 'todo-a', 5)
    const completed = completedTodos(done.todos)

    expect(completed).toHaveLength(1)
    expect(completed[0]).toMatchObject({ done: true, completedAt: 5 })

    const reopened = toggleTodo(done, 'todo-a', 8)
    expect(activeTodos(reopened.todos)).toHaveLength(1)
    expect(activeTodos(reopened.todos)[0].completedAt).toBeUndefined()
  })

  it('已完成按完成时间倒序排列', () => {
    let board = addTodo(addTodo(emptyBoard(), 'a', 1, 'todo-a'), 'b', 2, 'todo-b')
    board = toggleTodo(board, 'todo-a', 10)
    board = toggleTodo(board, 'todo-b', 20)

    expect(completedTodos(board.todos).map((todo) => todo.id)).toEqual(['todo-b', 'todo-a'])
  })

  it('完成待办时保留原始顺序', () => {
    let board = emptyBoard()
    for (const [text, id, now] of [
      ['1', 'todo-1', 1],
      ['2', 'todo-2', 2],
      ['3', 'todo-3', 3],
      ['4', 'todo-4', 4],
      ['5', 'todo-5', 5],
    ] as const) {
      board = addTodo(board, text, now, id)
    }

    board = toggleTodo(board, 'todo-2', 10)
    expect(allTodos(board.todos).map((todo) => todo.id)).toEqual([
      'todo-1',
      'todo-2',
      'todo-3',
      'todo-4',
      'todo-5',
    ])

    const added = addTodo(board, '6', 20, 'todo-6')
    expect(allTodos(added.todos).map((todo) => todo.text)).toEqual(['1', '2', '3', '4', '5', '6'])
    expect(activeTodos(added.todos).map((todo) => todo.text)).toEqual(['1', '3', '4', '5', '6'])
  })

  it('完整列表中删除待办后其余条目顺序不变', () => {
    let board = emptyBoard()
    for (const index of [1, 2, 3, 4]) {
      board = addTodo(board, `${index}`, index, `todo-${index}`)
    }
    board = toggleTodo(board, 'todo-2', 10)
    board = deleteTodo(board, 'todo-3')

    expect(allTodos(board.todos).map((todo) => todo.text)).toEqual(['1', '2', '4'])
  })

  it('拖动待办时已完成条目位置保持不变', () => {
    let board = emptyBoard()
    for (const index of [1, 2, 3, 4]) {
      board = addTodo(board, `${index}`, index, `todo-${index}`)
    }
    board = toggleTodo(board, 'todo-2', 10)
    board = moveTodo(board, 'todo-4', 0)

    expect(allTodos(board.todos).map((todo) => todo.text)).toEqual(['4', '2', '1', '3'])
  })

  it('重命名、删除、拖动与清除已完成', () => {
    let board = addTodo(addTodo(addTodo(emptyBoard(), 'a', 1, 'todo-a'), 'b', 2, 'todo-b'), 'c', 3, 'todo-c')
    board = updateTodoText(board, 'todo-a', ' 新的名称 ')
    expect(activeTodos(board.todos)[0].text).toBe('新的名称')

    board = moveTodo(board, 'todo-c', 0)
    expect(activeTodos(board.todos).map((todo) => todo.id)).toEqual([
      'todo-c',
      'todo-a',
      'todo-b',
    ])

    board = deleteTodo(board, 'todo-b')
    expect(activeTodos(board.todos).map((todo) => todo.id)).toEqual(['todo-c', 'todo-a'])

    board = toggleTodo(board, 'todo-c', 9)
    board = clearCompletedTodos(board)
    expect(activeTodos(board.todos).map((todo) => todo.id)).toEqual(['todo-a'])
    expect(board.todos.every((todo) => !todo.done)).toBe(true)
  })
})
