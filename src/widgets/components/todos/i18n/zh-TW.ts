export default {
  meta: { title: '待辦事項', description: '簡單直接的每日待辦清單' },
  widgets: {
    board: {
      todos: {
        addPlaceholder: '新增一項待辦，按 Enter 確認',
        add: '新增待辦',
        markDone: '標記為已完成',
        markUndone: '標記為未完成',
        renameHint: '按兩下重新命名',
        dragSort: '拖曳排序',
        delete: '刪除待辦',
        splitView: '分組顯示：待辦與已完成分開',
        allView: '完整清單：已完成的保留在原位置',
        emptyAll: '還沒有待辦，新增一項開始吧',
        emptyActive: '今天的事情都完成啦',
        completed: '已完成 {count}',
        clearCompletedCount: '清除已完成 {count}',
        clear: '清除',
        confirmTitle: '清除全部已完成待辦？',
        confirmDescription: '將刪除 {count} 條已完成記錄，無法復原。',
      },
    },
  },
} as const
