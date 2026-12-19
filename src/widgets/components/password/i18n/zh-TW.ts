export default {
  meta: { title: '隨機密碼', description: '依長度與字元集產生隨機密碼' },
  actions: { copied: '已複製', copy: '複製', refresh: '重新產生密碼' },
  fields: { generated: '產生的密碼', length: '長度', passwordLength: '密碼長度' },
  options: { lowercase: '小寫', uppercase: '大寫', numbers: '數字', symbols: '符號' },
} as const
