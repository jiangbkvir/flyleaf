export default {
  meta: { title: 'QQ 头像解析', description: '输入 QQ 号查看、复制或打开高清头像' },
  fields: { qq: 'QQ 号', placeholder: '输入 QQ 号' },
  actions: { resolve: '解析', copy: '复制头像链接', open: '打开头像原图', retry: '重试' },
  labels: { avatar: 'QQ {qq} 的头像', account: 'QQ {qq}', highResolution: '640 × 640 高清头像', fallback: '已切换备用线路' },
  states: { invalid: '请输入 5–12 位、且不以 0 开头的 QQ 号', copied: '头像链接已复制', copyFailed: '复制失败，请手动复制', imageFailed: '头像加载失败，请稍后重试', prompt: '输入 QQ 号获取头像', retryHint: '点击解析或按 Enter 重试', hint: '支持 5–12 位数字，按 Enter 快速解析' },
} as const
