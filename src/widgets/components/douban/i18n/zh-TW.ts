export default {
  meta: { title: '豆瓣電影推薦', description: '豆瓣電影、劇集與綜藝推薦' },
  tabs: { movie: '電影', tvChinese: '國產劇', tvGlobal: '海外劇', showChinese: '國內綜藝', showGlobal: '海外綜藝' },
  actions: { refresh: '重新整理豆瓣榜單' },
  states: { error: '豆瓣榜單載入失敗', retry: '重試', empty: '暫無推薦' },
  ratingCount: '獲得 {count} 則評價',
} as const
