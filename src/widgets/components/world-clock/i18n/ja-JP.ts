export default {
  meta: { title: '世界時計', description: '都市ごとの現在時刻と時差を確認' },
  views: { focus: 'フォーカス', list: '一覧' },
  status: { cities: '{count} 都市 · リアルタイム', updated: '{count} 都市 · リアルタイム更新', unavailable: '時刻を取得できません', local: '現地', today: '今日', tomorrow: '明日', yesterday: '昨日', day: '{count} 日', dayPositive: '+{count} 日', am: '午前', pm: '午後' },
  actions: { previous: '前の都市', next: '次の都市', all: 'すべての都市' },
  cities: { beijing: { name: '北京', country: '中国' }, tokyo: { name: '東京', country: '日本' }, london: { name: 'ロンドン', country: 'イギリス' }, 'new-york': { name: 'ニューヨーク', country: 'アメリカ' }, 'los-angeles': { name: 'ロサンゼルス', country: 'アメリカ' }, sydney: { name: 'シドニー', country: 'オーストラリア' }, paris: { name: 'パリ', country: 'フランス' }, dubai: { name: 'ドバイ', country: 'アラブ首長国連邦' } },
} as const
