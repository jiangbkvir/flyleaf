export default {
  meta: { title: 'Epic 無料ゲーム', description: 'Epic Store の今週の無料ゲームと近日無料のゲーム' },
  tabs: { free: '今週無料', upcoming: '近日無料' },
  states: { free: '無料配布中', announced: '予告', error: 'Epic 無料ゲームを読み込めませんでした', retry: '再試行', noFree: '今週の無料ゲームはありません', noUpcoming: '近日無料のゲームはありません' },
  actions: { refresh: 'Epic 無料ゲームを更新' },
  deadline: { limited: '期間限定無料', upcoming: '近日無料', until: '{date} まで無料', from: '{date} から無料' },
} as const
