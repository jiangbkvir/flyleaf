export default {
  meta: { title: 'Epic 免费游戏', description: 'Epic 商城本周免费与即将免费的游戏' },
  tabs: { free: '本周免费', upcoming: '即将免费' },
  states: { free: '免费中', announced: '预告', error: 'Epic 免费游戏加载失败', retry: '重试', noFree: '本周暂无免费游戏', noUpcoming: '暂无即将免费的游戏' },
  actions: { refresh: '刷新 Epic 免费游戏' },
  deadline: { limited: '限时免费', upcoming: '即将免费', until: '免费至 {date}', from: '{date} 起免费' },
} as const
