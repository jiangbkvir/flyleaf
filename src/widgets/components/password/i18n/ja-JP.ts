export default {
  meta: { title: 'ランダムパスワード', description: '長さと文字種を指定してパスワードを生成' },
  actions: { copied: 'コピーしました', copy: 'コピー', refresh: 'パスワードを更新' },
  fields: { generated: '生成されたパスワード', length: '長さ', passwordLength: 'パスワードの長さ' },
  options: { lowercase: '小文字', uppercase: '大文字', numbers: '数字', symbols: '記号' },
} as const
