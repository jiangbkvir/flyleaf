export default {
  meta: { title: 'Cron 表達式', description: '解析 Cron 表達式並預覽接下來幾次執行時間' },
  fields: {
    minute: { short: '分', label: '分鐘' }, hour: { short: '時', label: '小時' },
    day: { short: '日', label: '日期' }, month: { short: '月', label: '月份' }, weekday: { short: '週', label: '星期' },
  },
  errors: {
    emptyExpression: '請輸入 Cron 表達式', segmentCount: '需要 5 段（分 時 日 月 週），目前為 {count} 段',
    fieldEmpty: '{field}不能為空', fieldFormat: '{field}格式不正確', stepFormat: '{field}步長格式不正確',
    stepPositive: '{field}步長應為正整數', stepGreater: '{field}步長應大於 0', rangeFormat: '{field}範圍格式不正確',
    outOfRange: '{field}包含超出範圍的值', rangeOrder: '{field}範圍起始值不能大於結束值', noValues: '{field}沒有有效取值',
  },
  weekday: { workday: '工作日', weekend: '週末', single: '每週{day}', range: '每週{from}至週{to}' },
  weekdayNames: {
    0: '日',
    1: '一',
    2: '二',
    3: '三',
    4: '四',
    5: '五',
    6: '六',
  },
  description: {
    everyMinute: '每分鐘執行', everyMinutes: '每 {count} 分鐘執行', hourly: '每小時整點執行', hourlyMinute: '每小時第 {minute} 分執行',
    everyHours: '每 {count} 小時整點執行', everyHoursMinute: '每 {hours} 小時的第 {minute} 分執行', daily: '每天 {time} 執行',
    weekday: '{weekday} {time} 執行', monthly: '每月 {day} 日 {time} 執行', yearly: '每年 {month} 月 {day} 日 {time} 執行',
    month: '{month} 月', day: '{day} 日', weekdayFallback: '星期 {weekday}', everyDay: '每天', everyHourMinute: '每小時第 {minute} 分',
    minuteStep: '每 {count} 分鐘', minuteOnly: '第 {minute} 分', hoursWithClock: '每 {count} 小時 {clock}', generic: '{date} {clock} 執行',
  },
  presets: {
    everyMinute: '每分鐘', everyFiveMinutes: '每 5 分鐘', hourly: '每小時整點', dailyMidnight: '每天 0 點', dailyNine: '每天 9 點',
    weekdayNine: '工作日 9 點', mondayNine: '每週一 9 點', monthlyFirst: '每月 1 日',
  },
  actions: { copy: '複製 Cron 表達式' }, states: { copied: '已複製 Cron 表達式' },
  runs: { next: '下次', ordinal: '第 {count} 次', none: '未來 4 年內沒有符合時間', today: '今天 {time}', tomorrow: '明天 {time}', dayAfterTomorrow: '後天 {time}' },
} as const
