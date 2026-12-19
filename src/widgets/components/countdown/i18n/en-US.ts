export default {
  meta: { title: 'Countdown · Holidays', description: 'Countdowns, holidays, and lunar dates' },
  tabs: { mine: 'My countdowns', holiday: 'Public holidays' },
  calendar: { solar: 'Solar', lunar: 'Lunar' },
  fields: { title: 'Name (optional)', month: 'Month', day: 'Day' },
  actions: { save: 'Save', cancel: 'Cancel', add: 'Add', edit: 'Edit', delete: 'Delete' },
  status: { count: '{count} items' },
  empty: 'Add your first countdown or anniversary',
  lunar: {
    month: 'Month {count}',
    day: 'Day {count}',
    date: 'Lunar {month}/{day}',
    repeat: 'Repeats every lunar year',
    next: 'Next {date}',
  },
  countdown: { daysAfter: 'days to go', daysBefore: 'days ago', today: 'today' },
} as const
