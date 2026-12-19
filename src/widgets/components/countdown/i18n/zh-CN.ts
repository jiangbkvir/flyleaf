export default {
  meta: { title: '倒数日 · 节假日', description: '倒数日、节假日与农历日期' },
  tabs: { mine: '我的倒数日', holiday: '法定节假日' },
  calendar: { solar: '公历', lunar: '农历' },
  fields: { title: '名称（可选）', month: '月份', day: '日期' },
  actions: { save: '保存', cancel: '取消', add: '添加', edit: '编辑', delete: '删除' },
  status: { count: '共 {count} 项' },
  empty: '添加第一个倒数日或纪念日',
  lunar: {
    month: '第 {count} 月',
    day: '第 {count} 日',
    date: '{month} 月 {day} 日',
    repeat: '农历每年重复',
    next: '下次 {date}',
  },
  countdown: { daysAfter: '天后', daysBefore: '天前', today: '就是今天' },
} as const
