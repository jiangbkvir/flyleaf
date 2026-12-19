export default {
  meta: { title: 'To-dos', description: 'A simple daily to-do list' },
  widgets: {
    board: {
      todos: {
        addPlaceholder: 'Add a to-do and press Enter',
        add: 'Add to-do',
        markDone: 'Mark as done',
        markUndone: 'Mark as not done',
        renameHint: 'Double-click to rename',
        dragSort: 'Drag to reorder',
        delete: 'Delete to-do',
        splitView: 'Grouped view: separate active and completed',
        allView: 'Full list: keep completed items in place',
        emptyAll: 'No to-dos yet. Add one to get started.',
        emptyActive: 'Everything for today is done',
        completed: 'Completed {count}',
        clearCompletedCount: 'Clear completed {count}',
        clear: 'Clear',
        confirmTitle: 'Clear all completed to-dos?',
        confirmDescription: 'This will delete {count} completed records and cannot be undone.',
      },
    },
  },
} as const
