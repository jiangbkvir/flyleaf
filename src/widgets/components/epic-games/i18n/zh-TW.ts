export default {
  meta: { title: 'Epic 免費遊戲', description: 'Epic 商城本週免費與即將免費的遊戲' },
  tabs: { free: '本週免費', upcoming: '即將免費' },
  states: { free: '免費中', announced: '預告', error: 'Epic 免費遊戲載入失敗', retry: '重試', noFree: '本週暫無免費遊戲', noUpcoming: '暫無即將免費的遊戲' },
  actions: { refresh: '重新整理 Epic 免費遊戲' },
  deadline: { limited: '限時免費', upcoming: '即將免費', until: '免費至 {date}', from: '{date} 起免費' },
} as const
