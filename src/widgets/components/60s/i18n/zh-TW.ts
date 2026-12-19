export default {
  meta: { title: '每日 60 秒', description: '每天一分鐘，了解天下事' },
  widgets: {
    feeds: {
      empty: '暫無資料',
      loadFailed: '載入失敗，請稍後再試',
      retry: '重試',
      refresh: '重新整理資訊',
      refreshDaily: '重新整理每日 60 秒',
      quoteLabel: '微語',
      year: '{year} 年',
      lunarDateNamed: '{yearName}年 {monthName}{dayName}',
      lunarDateNumeric: '{year}年{month}月{day}日',
    },
  },
} as const
