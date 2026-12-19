export default {
  meta: { title: 'Daily 60 Seconds', description: 'One minute a day to catch up with the world' },
  widgets: {
    feeds: {
      empty: 'No data yet',
      loadFailed: 'Failed to load. Please try again.',
      retry: 'Retry',
      refresh: 'Refresh feed',
      refreshDaily: 'Refresh Daily 60s',
      quoteLabel: 'Note',
      year: '{year}',
      lunarDateNamed: 'Lunar year {yearName} · {monthName} {dayName}',
      lunarDateNumeric: 'Lunar date {year}-{month}-{day}',
    },
  },
} as const
