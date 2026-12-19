export default {
  meta: { title: '倒數日 · 假期', description: '倒數日、假期與農曆日期' },
  tabs: { mine: '我的倒數日', holiday: '法定假期' },
  calendar: { solar: '公曆', lunar: '農曆' },
  fields: { title: '名稱（選填）', month: '月份', day: '日期' },
  actions: { save: '儲存', cancel: '取消', add: '新增', edit: '編輯', delete: '刪除' },
  status: { count: '共 {count} 項' },
  empty: '新增第一個倒數日或紀念日',
  lunar: {
    month: '第 {count} 月',
    day: '第 {count} 日',
    date: '{month} 月 {day} 日',
    repeat: '農曆每年重複',
    next: '下次 {date}',
  },
  countdown: { daysAfter: '天後', daysBefore: '天前', today: '就是今天' },
} as const
