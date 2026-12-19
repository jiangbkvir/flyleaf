export default {
  meta: { title: 'カウントダウン · 祝日', description: 'カウントダウン、祝日、旧暦の日付' },
  tabs: { mine: 'マイカウントダウン', holiday: '祝日' },
  calendar: { solar: '新暦', lunar: '旧暦' },
  fields: { title: '名前（任意）', month: '月', day: '日' },
  actions: { save: '保存', cancel: 'キャンセル', add: '追加', edit: '編集', delete: '削除' },
  status: { count: '{count} 件' },
  empty: '最初のカウントダウンまたは記念日を追加',
  lunar: {
    month: '{count}月',
    day: '{count}日',
    date: '旧暦 {month}/{day}',
    repeat: '旧暦の毎年繰り返し',
    next: '次回 {date}',
  },
  countdown: { daysAfter: '日後', daysBefore: '日前', today: '今日' },
} as const
