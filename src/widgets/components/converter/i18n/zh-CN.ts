export default {
  meta: { title: '单位换算', description: '长度、重量、温度、面积与数据大小换算' },
  categories: { length: '长度', weight: '重量', area: '面积', data: '数据', temp: '温度' },
  units: { m: '米', km: '千米', cm: '厘米', mm: '毫米', inch: '英寸', foot: '英尺', mile: '英里', chi: '市尺', kg: '千克', g: '克', jin: '斤', liang: '两', ton: '吨', lb: '磅', oz: '盎司', sqm: '平方米', mu: '亩', hectare: '公顷', sqkm: '平方千米', sqft: '平方英尺', b: 'B', kb: 'KB', mb: 'MB', gb: 'GB', tb: 'TB', c: '摄氏度', f: '华氏度', k: '开尔文' },
  from: '从', to: '到', value: '待换算数值',
} as const
