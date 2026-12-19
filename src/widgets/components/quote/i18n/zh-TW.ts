export default {
  meta: { title: '每日一句', description: '每次開啟頁面取得一句新的話' },
  actions: { refresh: '換一句每日一句' },
  states: { error: '取得每日一句失敗，點右上角重新整理重試' },
} as const
