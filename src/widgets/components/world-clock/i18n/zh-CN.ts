export default {
  meta: { title: '世界时钟', description: '查看不同城市的当前时间与时差' },
  views: { focus: '聚焦', list: '列表' },
  status: { cities: '{count} 个城市 · 实时', updated: '{count} 个城市 · 实时更新', unavailable: '时间不可用', local: '本地', today: '今天', tomorrow: '明天', yesterday: '昨天', day: '{count} 天', dayPositive: '+{count} 天', am: '上午', pm: '下午' },
  actions: { previous: '上一个城市', next: '下一个城市', all: '全部城市' },
  cities: { beijing: { name: '北京', country: '中国' }, tokyo: { name: '东京', country: '日本' }, london: { name: '伦敦', country: '英国' }, 'new-york': { name: '纽约', country: '美国' }, 'los-angeles': { name: '洛杉矶', country: '美国' }, sydney: { name: '悉尼', country: '澳大利亚' }, paris: { name: '巴黎', country: '法国' }, dubai: { name: '迪拜', country: '阿联酋' } },
} as const
