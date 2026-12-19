export default {
  meta: { title: 'Cron 式', description: 'Cron 式を解析して次の実行時刻を確認' },
  fields: { minute: { short: '分', label: '分' }, hour: { short: '時', label: '時' }, day: { short: '日', label: '日' }, month: { short: '月', label: '月' }, weekday: { short: '曜', label: '曜日' } },
  errors: { emptyExpression: 'Cron 式を入力してください', segmentCount: '5 つのフィールドが必要です（{count} 個）', fieldEmpty: '{field}を入力してください', fieldFormat: '{field}の形式が正しくありません', stepFormat: '{field}のステップ形式が正しくありません', stepPositive: '{field}のステップは正の整数です', stepGreater: '{field}のステップは 0 より大きくしてください', rangeFormat: '{field}の範囲形式が正しくありません', outOfRange: '{field}に範囲外の値があります', rangeOrder: '{field}の範囲の順序が正しくありません', noValues: '{field}に有効な値がありません' },
  weekday: { workday: '平日', weekend: '週末', single: '毎週{day}', range: '毎週{from}から{to}' },
  weekdayNames: {
    0: '日曜日',
    1: '月曜日',
    2: '火曜日',
    3: '水曜日',
    4: '木曜日',
    5: '金曜日',
    6: '土曜日',
  },
  description: { everyMinute: '毎分実行', everyMinutes: '{count}分ごとに実行', hourly: '毎時ちょうどに実行', hourlyMinute: '毎時 {minute} 分に実行', everyHours: '{count}時間ごとの正時に実行', everyHoursMinute: '{hours}時間ごとの {minute} 分に実行', daily: '毎日 {time} に実行', weekday: '{weekday} {time} に実行', monthly: '毎月 {day} 日 {time} に実行', yearly: '毎年 {month}月{day}日 {time} に実行', month: '{month}月', day: '{day}日', weekdayFallback: '曜日 {weekday}', everyDay: '毎日', everyHourMinute: '毎時 {minute} 分', minuteStep: '{count}分ごと', minuteOnly: '{minute}分', hoursWithClock: '{count}時間ごと {clock}', generic: '{date} {clock} に実行' },
  presets: { everyMinute: '毎分', everyFiveMinutes: '5分ごと', hourly: '毎時', dailyMidnight: '毎日 0 時', dailyNine: '毎日 9 時', weekdayNine: '平日 9 時', mondayNine: '毎週月曜 9 時', monthlyFirst: '毎月 1 日' },
  actions: { copy: 'Cron 式をコピー' }, states: { copied: 'Cron 式をコピーしました' },
  runs: { next: '次回', ordinal: '{count} 回目', none: '今後 4 年間に一致する時刻はありません', today: '今日 {time}', tomorrow: '明日 {time}', dayAfterTomorrow: '明後日 {time}' },
} as const
