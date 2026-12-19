export default {
  meta: { title: 'BMI · 體脂 · BMR', description: '根據身高體重估算 BMI、體脂率與基礎代謝' },
  bodyFat: '體脂率', estimate: 'Deurenberg 估算', height: '身高', weight: '體重', age: '年齡', years: '歲', sex: '性別', male: '男', female: '女',
  category: { muted: '請輸入資料', low: '偏瘦', normal: '正常', high: '偏重', obese: '肥胖' },
  note: '體脂率和 BMR 為公式估算，僅供健康參考，不能取代醫學檢測。',
} as const
