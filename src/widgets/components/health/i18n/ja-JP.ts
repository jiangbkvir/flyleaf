export default {
  meta: { title: 'BMI · 体脂肪 · BMR', description: 'BMI、体脂肪率、基礎代謝量を推定' },
  bodyFat: '体脂肪率', estimate: 'Deurenberg 推定', height: '身長', weight: '体重', age: '年齢', years: '歳', sex: '性別', male: '男性', female: '女性',
  category: { muted: 'データを入力してください', low: '低体重', normal: '標準', high: '過体重', obese: '肥満' },
  note: '体脂肪率と BMR は参考用の推定値であり、医学的検査の代わりにはなりません。',
} as const
