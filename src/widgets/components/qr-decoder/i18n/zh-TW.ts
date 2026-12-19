export default {
  meta: { title: 'QR Code 解析', description: '從圖片辨識並解析 QR Code 內容' },
  actions: { choose: '選擇圖片', clear: '清除', copy: '複製解析結果', open: '開啟解析出的連結' },
  states: { success: 'QR Code 解析成功', copied: '已複製解析結果', choose: '選擇或拖入 QR Code 圖片', pending: '待解析 QR Code', prompt: '點擊或拖入 QR Code 圖片', local: '圖片只在本機解析，不會上傳', drop: '放開即可解析', loading: '正在辨識 QR Code…', max: '最大 {count} MB', result: '解析結果', error: '解析失敗，請重試', imageLoad: '圖片載入失敗，請換一張圖片', dimensions: '無法讀取圖片尺寸', unsupported: '目前瀏覽器不支援圖片解析', notFound: '沒有辨識到 QR Code，請換一張更清晰的圖片', invalidType: '請選擇圖片檔案', invalidFile: '圖片檔案無效', tooLarge: '圖片不能超過 {count} MB' },
} as const
