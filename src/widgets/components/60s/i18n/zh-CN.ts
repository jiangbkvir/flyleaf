export default {
  meta: { title: '每日 60 秒', description: '每天一分钟，了解天下事' },
  widgets: {
    feeds: {
      empty: '暂无数据',
      loadFailed: '加载失败，请稍后重试',
      retry: '重试',
      refresh: '刷新资讯',
      refreshDaily: '刷新每日 60 秒',
      quoteLabel: '微语',
      year: '{year} 年',
      lunarDateNamed: '{yearName}年 {monthName}{dayName}',
      lunarDateNumeric: '{year}年{month}月{day}日',
    },
  },
} as const
