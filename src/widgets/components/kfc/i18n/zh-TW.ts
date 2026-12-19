export default {
  meta: { title: '瘋狂星期四文案', description: '隨機取得一則 KFC 瘋狂星期四文案，可複製或換一則' },
  actions: { copy: '複製瘋狂星期四文案', refresh: '換一則瘋狂星期四文案' },
  states: { unsupportedClipboard: '目前瀏覽器不支援自動複製', copied: '瘋狂星期四文案已複製', copyFailed: '複製失敗，請手動選取文案', loadFailed: '文案載入失敗，點重新整理重試', empty: '目前沒有文案，點右上角重新整理換一則' },
  title: 'KFC 瘋狂星期四', item: '60s 文案 #{index}',
} as const
