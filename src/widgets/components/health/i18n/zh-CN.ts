export default {
  meta: { title: 'BMI · 体脂 · BMR', description: '根据身高体重估算 BMI、体脂率与基础代谢' },
  bodyFat: '体脂率', estimate: 'Deurenberg 估算', height: '身高', weight: '体重', age: '年龄', years: '岁', sex: '性别', male: '男', female: '女',
  category: { muted: '请输入数据', low: '偏瘦', normal: '正常', high: '偏胖', obese: '肥胖' },
  note: '体脂率和 BMR 为公式估算，仅供健康参考，不能替代医学检测。',
} as const
