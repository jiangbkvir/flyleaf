export default {
  meta: { title: '二维码生成', description: '把文本或链接生成二维码并下载' },
  levels: { L: '容错 7%', M: '容错 15%', Q: '容错 25%', H: '容错 30%' },
  actions: { copy: '复制二维码内容', download: '下载二维码', clear: '清空内容' },
  fields: { content: '二维码内容', level: '二维码容错级别' },
  placeholders: { input: '输入文字或链接', realtime: '输入文字或链接，实时生成二维码' },
  states: { copied: '二维码内容已复制', tooLong: '内容不能超过 {count} 个字符', invalid: '内容过长或无法编码，请缩短后重试', preview: '二维码预览', empty: '输入内容后自动生成二维码', generated: '已生成 · 可下载 PNG 或复制原文', thumbnail: '二维码缩略图' },
} as const
