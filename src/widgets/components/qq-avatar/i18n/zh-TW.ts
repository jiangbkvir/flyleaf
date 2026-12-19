export default {
  meta: { title: 'QQ 頭像解析', description: '輸入 QQ 號查看、複製或開啟高清頭像' },
  fields: { qq: 'QQ 號', placeholder: '輸入 QQ 號' },
  actions: { resolve: '解析', copy: '複製頭像連結', open: '開啟頭像原圖', retry: '重試' },
  labels: { avatar: 'QQ {qq} 的頭像', account: 'QQ {qq}', highResolution: '640 × 640 高清頭像', fallback: '已切換備用線路' },
  states: { invalid: '請輸入 5–12 位且不以 0 開頭的 QQ 號', copied: '頭像連結已複製', copyFailed: '複製失敗，請手動複製', imageFailed: '頭像載入失敗，請稍後再試', prompt: '輸入 QQ 號取得頭像', retryHint: '點擊解析或按 Enter 重試', hint: '支援 5–12 位數字，按 Enter 快速解析' },
} as const
