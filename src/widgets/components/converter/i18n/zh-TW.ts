export default {
  meta: { title: '單位換算', description: '長度、重量、溫度、面積與資料大小換算' },
  categories: { length: '長度', weight: '重量', area: '面積', data: '資料', temp: '溫度' },
  units: { m: '公尺', km: '公里', cm: '公分', mm: '毫米', inch: '英吋', foot: '英呎', mile: '英里', chi: '市尺', kg: '公斤', g: '公克', jin: '市斤', liang: '市兩', ton: '噸', lb: '磅', oz: '盎司', sqm: '平方公尺', mu: '畝', hectare: '公頃', sqkm: '平方公里', sqft: '平方英呎', b: 'B', kb: 'KB', mb: 'MB', gb: 'GB', tb: 'TB', c: '攝氏度', f: '華氏度', k: '克爾文' },
  from: '從', to: '到', value: '待換算數值',
} as const
