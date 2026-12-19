export default {
  meta: { title: 'IT 資訊', description: '60s API 即時資訊' },
  widgets: {
    feeds: {
      empty: '暫無資料',
      loadFailed: '載入失敗，請稍後再試',
      retry: '重試',
      refresh: '重新整理資訊',
      refreshDaily: '重新整理每日 60 秒',
      quoteLabel: '微語',
      year: '{year} 年',
    },
  },
} as const
