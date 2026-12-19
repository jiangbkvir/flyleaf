export default {
  meta: { title: '疯狂星期四文案', description: '随机获取一条 KFC 疯狂星期四文案，可复制或换一条' },
  actions: { copy: '复制疯狂星期四文案', refresh: '换一条疯狂星期四文案' },
  states: { unsupportedClipboard: '当前浏览器不支持自动复制', copied: '疯狂星期四文案已复制', copyFailed: '复制失败，请手动选择文案', loadFailed: '文案加载失败，点刷新重试', empty: '暂无文案，点右上角刷新换一条' },
  title: 'KFC 疯狂星期四', item: '60s 文案 #{index}',
} as const
