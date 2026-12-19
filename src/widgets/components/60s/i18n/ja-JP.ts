export default {
  meta: { title: '毎日 60 秒', description: '一日一分で世界のニュースをチェック' },
  widgets: {
    feeds: {
      empty: 'データがありません',
      loadFailed: '読み込めませんでした。もう一度お試しください。',
      retry: '再試行',
      refresh: 'フィードを更新',
      refreshDaily: '毎日の 60 秒を更新',
      quoteLabel: 'ひとこと',
      year: '{year} 年',
      lunarDateNamed: '旧暦 {yearName}年 {monthName}{dayName}',
      lunarDateNumeric: '旧暦 {year}年{month}月{day}日',
    },
  },
} as const
