export default {
  meta: { title: 'Douban Picks', description: 'Douban movies, series, and variety picks' },
  tabs: { movie: 'Movies', tvChinese: 'Chinese TV', tvGlobal: 'International TV', showChinese: 'Chinese Variety', showGlobal: 'International Variety' },
  actions: { refresh: 'Refresh Douban picks' },
  states: { error: 'Could not load Douban picks', retry: 'Retry', empty: 'No recommendations yet' },
  ratingCount: '{count} ratings',
} as const
