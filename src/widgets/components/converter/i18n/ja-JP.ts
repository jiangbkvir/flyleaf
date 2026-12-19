export default {
  meta: { title: '単位換算', description: '長さ、重量、温度、面積、データサイズを換算' },
  categories: { length: '長さ', weight: '重さ', area: '面積', data: 'データ', temp: '温度' },
  units: { m: 'メートル', km: 'キロメートル', cm: 'センチメートル', mm: 'ミリメートル', inch: 'インチ', foot: 'フィート', mile: 'マイル', chi: '市尺（中国）', kg: 'キログラム', g: 'グラム', jin: '斤（500 g）', liang: '両（50 g）', ton: 'トン', lb: 'ポンド', oz: 'オンス', sqm: '平方メートル', mu: '畝（中国）', hectare: 'ヘクタール', sqkm: '平方キロメートル', sqft: '平方フィート', b: 'B', kb: 'KB', mb: 'MB', gb: 'GB', tb: 'TB', c: '摂氏', f: '華氏', k: 'ケルビン' },
  from: '換算元', to: '換算先', value: '換算する数値',
} as const
