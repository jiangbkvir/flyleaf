export default {
  meta: { title: '待办事项', description: '简单直接的每日待办清单' },
  widgets: {
    board: {
      todos: {
        addPlaceholder: '添加一个待办，回车确认',
        add: '添加待办',
        markDone: '标记为已完成',
        markUndone: '标记为未完成',
        renameHint: '双击重命名',
        dragSort: '拖动排序',
        delete: '删除待办',
        splitView: '分组显示：待办与已完成分开',
        allView: '完整列表：已完成的保留在原位置',
        emptyAll: '还没有待办，添加一条开始吧',
        emptyActive: '今天的事情都完成啦',
        completed: '已完成 {count}',
        clearCompletedCount: '清除已完成 {count}',
        clear: '清除',
        confirmTitle: '清除全部已完成待办？',
        confirmDescription: '将删除 {count} 条已完成记录，无法恢复。',
      },
    },
  },
} as const
