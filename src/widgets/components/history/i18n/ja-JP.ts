export default {
  meta: { title: '今日は何の日', description: '60s API の歴史ニュース' },
  widgets: {
    feeds: {
      empty: 'データがありません',
      loadFailed: '読み込めませんでした。もう一度お試しください。',
      retry: '再試行',
      refresh: 'フィードを更新',
      refreshDaily: '毎日の 60 秒を更新',
      quoteLabel: 'ひとこと',
      year: '{year} 年',
    },
  },
} as const
