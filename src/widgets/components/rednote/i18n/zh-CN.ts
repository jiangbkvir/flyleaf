export default {
  meta: { title: '小红书热点', description: '60s API 实时资讯' },
  widgets: {
    feeds: {
      empty: '暂无数据',
      loadFailed: '加载失败，请稍后重试',
      retry: '重试',
      refresh: '刷新资讯',
      refreshDaily: '刷新每日 60 秒',
      quoteLabel: '微语',
      year: '{year} 年',
    },
  },
} as const
