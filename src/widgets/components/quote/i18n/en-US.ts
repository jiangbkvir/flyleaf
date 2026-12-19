export default {
  meta: { title: 'Daily Quote', description: 'Get a new quote each time you open the page' },
  actions: { refresh: 'Get another quote' },
  states: { error: 'Could not get a quote. Refresh to try again.' },
} as const
