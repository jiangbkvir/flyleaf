export default {
  meta: { title: 'Epic Free Games', description: 'Free and upcoming free games on the Epic Store' },
  tabs: { free: 'Free this week', upcoming: 'Coming soon' },
  states: { free: 'Free now', announced: 'Upcoming', error: 'Could not load Epic free games', retry: 'Retry', noFree: 'No free games this week', noUpcoming: 'No upcoming free games' },
  actions: { refresh: 'Refresh Epic free games' },
  deadline: { limited: 'Limited-time free', upcoming: 'Coming soon', until: 'Free until {date}', from: 'Free from {date}' },
} as const
