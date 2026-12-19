export default {
  meta: { title: 'QR Code 產生', description: '將文字或連結產生 QR Code 並下載' },
  levels: { L: '容錯 7%', M: '容錯 15%', Q: '容錯 25%', H: '容錯 30%' },
  actions: { copy: '複製 QR Code 內容', download: '下載 QR Code', clear: '清除內容' },
  fields: { content: 'QR Code 內容', level: 'QR Code 容錯等級' },
  placeholders: { input: '輸入文字或連結', realtime: '輸入文字或連結，即時產生 QR Code' },
  states: { copied: 'QR Code 內容已複製', tooLong: '內容不能超過 {count} 個字元', invalid: '內容過長或無法編碼，請縮短後重試', preview: 'QR Code 預覽', empty: '輸入內容後自動產生 QR Code', generated: '已產生 · 可下載 PNG 或複製原文', thumbnail: 'QR Code 縮圖' },
} as const
