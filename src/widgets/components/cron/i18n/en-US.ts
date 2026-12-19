export default {
  meta: { title: 'Cron Expression', description: 'Parse cron expressions and preview upcoming runs' },
  fields: { minute: { short: 'M', label: 'Minute' }, hour: { short: 'H', label: 'Hour' }, day: { short: 'D', label: 'Day' }, month: { short: 'Mo', label: 'Month' }, weekday: { short: 'W', label: 'Weekday' } },
  errors: { emptyExpression: 'Enter a cron expression', segmentCount: 'Five fields are required; received {count}', fieldEmpty: '{field} cannot be empty', fieldFormat: '{field} has an invalid format', stepFormat: '{field} has an invalid step', stepPositive: '{field} step must be a positive integer', stepGreater: '{field} step must be greater than 0', rangeFormat: '{field} has an invalid range', outOfRange: '{field} contains an out-of-range value', rangeOrder: '{field} range must be ascending', noValues: '{field} has no valid values' },
  weekday: { workday: 'Weekdays', weekend: 'Weekends', single: 'Every {day}', range: 'Every {from} through {to}' },
  weekdayNames: {
    0: 'Sunday',
    1: 'Monday',
    2: 'Tuesday',
    3: 'Wednesday',
    4: 'Thursday',
    5: 'Friday',
    6: 'Saturday',
  },
  description: { everyMinute: 'Runs every minute', everyMinutes: 'Runs every {count} minutes', hourly: 'Runs at the start of every hour', hourlyMinute: 'Runs at minute {minute} of every hour', everyHours: 'Runs every {count} hours on the hour', everyHoursMinute: 'Runs every {hours} hours at minute {minute}', daily: 'Runs daily at {time}', weekday: '{weekday} at {time}', monthly: 'Runs on day {day} of every month at {time}', yearly: 'Runs every year on {month}/{day} at {time}', month: 'Month {month}', day: 'Day {day}', weekdayFallback: 'Weekday {weekday}', everyDay: 'Every day', everyHourMinute: 'Minute {minute} of every hour', minuteStep: 'Every {count} minutes', minuteOnly: 'Minute {minute}', hoursWithClock: 'Every {count} hours {clock}', generic: '{date} {clock}' },
  presets: { everyMinute: 'Every minute', everyFiveMinutes: 'Every 5 minutes', hourly: 'Hourly', dailyMidnight: 'Daily at midnight', dailyNine: 'Daily at 9:00', weekdayNine: 'Weekdays at 9:00', mondayNine: 'Mondays at 9:00', monthlyFirst: 'First day monthly' },
  actions: { copy: 'Copy cron expression' }, states: { copied: 'Cron expression copied' },
  runs: { next: 'Next', ordinal: 'Run {count}', none: 'No matching time in the next four years', today: 'Today at {time}', tomorrow: 'Tomorrow at {time}', dayAfterTomorrow: 'The day after tomorrow at {time}' },
} as const
