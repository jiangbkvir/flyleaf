export default {
  meta: { title: '世界時鐘', description: '查看不同城市的目前時間與時差' },
  views: { focus: '聚焦', list: '列表' },
  status: { cities: '{count} 個城市 · 即時', updated: '{count} 個城市 · 即時更新', unavailable: '時間不可用', local: '本地', today: '今天', tomorrow: '明天', yesterday: '昨天', day: '{count} 天', dayPositive: '+{count} 天', am: '上午', pm: '下午' },
  actions: { previous: '上一個城市', next: '下一個城市', all: '全部城市' },
  cities: { beijing: { name: '北京', country: '中國' }, tokyo: { name: '東京', country: '日本' }, london: { name: '倫敦', country: '英國' }, 'new-york': { name: '紐約', country: '美國' }, 'los-angeles': { name: '洛杉磯', country: '美國' }, sydney: { name: '雪梨', country: '澳洲' }, paris: { name: '巴黎', country: '法國' }, dubai: { name: '杜拜', country: '阿聯酋' } },
} as const
