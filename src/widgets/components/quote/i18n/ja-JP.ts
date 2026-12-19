export default {
  meta: { title: '今日の一言', description: 'ページを開くたびに新しい言葉を表示' },
  actions: { refresh: '別の言葉を表示' },
  states: { error: '一言を取得できませんでした。右上の更新で再試行できます。' },
} as const
