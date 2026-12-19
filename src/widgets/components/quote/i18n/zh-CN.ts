export default {
  meta: { title: '每日一言', description: '每次打开页面获取一句新的一言' },
  actions: { refresh: '换一句每日一言' },
  states: { error: '一言获取失败，点右上角刷新重试' },
} as const
