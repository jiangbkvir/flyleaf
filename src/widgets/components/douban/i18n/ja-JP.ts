export default {
  meta: { title: 'Douban おすすめ', description: '豆瓣の映画・ドラマ・バラエティのおすすめ' },
  tabs: { movie: '映画', tvChinese: '中国ドラマ', tvGlobal: '海外ドラマ', showChinese: '中国バラエティ', showGlobal: '海外バラエティ' },
  actions: { refresh: 'Douban ランキングを更新' },
  states: { error: 'Douban ランキングを読み込めませんでした', retry: '再試行', empty: 'おすすめはありません' },
  ratingCount: '{count} 件の評価',
} as const
