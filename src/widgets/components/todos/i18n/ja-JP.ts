export default {
  meta: { title: 'ToDo', description: 'シンプルな毎日のタスクリスト' },
  widgets: {
    board: {
      todos: {
        addPlaceholder: 'タスクを入力して Enter で追加',
        add: 'タスクを追加',
        markDone: '完了にする',
        markUndone: '未完了に戻す',
        renameHint: 'ダブルクリックで名前を変更',
        dragSort: 'ドラッグして並べ替え',
        delete: 'タスクを削除',
        splitView: 'グループ表示：未完了と完了を分ける',
        allView: '一覧表示：完了も元の位置に保つ',
        emptyAll: 'タスクがありません。追加して始めましょう。',
        emptyActive: '今日のタスクはすべて完了しました',
        completed: '完了 {count}',
        clearCompletedCount: '完了 {count} 件をクリア',
        clear: 'クリア',
        confirmTitle: '完了したタスクをすべてクリアしますか？',
        confirmDescription: '{count} 件の完了記録を削除します。元に戻せません。',
      },
    },
  },
} as const
