export default {
  meta: { title: '豆瓣电影推荐', description: '豆瓣电影、剧集与综艺推荐' },
  tabs: { movie: '电影', tvChinese: '国产剧', tvGlobal: '海外剧', showChinese: '国内综艺', showGlobal: '海外综艺' },
  actions: { refresh: '刷新豆瓣榜单' },
  states: { error: '豆瓣榜单加载失败', retry: '重试', empty: '暂无推荐' },
  ratingCount: '{count}人评',
} as const
