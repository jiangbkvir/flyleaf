export default {
  meta: { title: '随机密码', description: '按长度与字符集生成随机密码' },
  actions: { copied: '已复制', copy: '复制', refresh: '刷新密码' },
  fields: { generated: '生成的密码', length: '长度', passwordLength: '密码长度' },
  options: { lowercase: '小写', uppercase: '大写', numbers: '数字', symbols: '符号' },
} as const
