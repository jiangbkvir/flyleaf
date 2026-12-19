export default {
  meta: { title: 'Xiaohongshu Trending', description: 'Real-time news from the 60s API' },
  widgets: {
    feeds: {
      empty: 'No data yet',
      loadFailed: 'Failed to load. Please try again.',
      retry: 'Retry',
      refresh: 'Refresh feed',
      refreshDaily: 'Refresh Daily 60s',
      quoteLabel: 'Note',
      year: '{year}',
    },
  },
} as const
