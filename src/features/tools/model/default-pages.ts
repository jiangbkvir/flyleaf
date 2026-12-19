import type { ToolCardConfig, ToolLayoutItem, ToolPageData } from '@/types'

const WORK_LAYOUT: ToolLayoutItem[] = [
  { i: 'quote', x: 0, y: 5, w: 4, h: 2 },
  { i: 'weather', x: 4, y: 5, w: 4, h: 3 },
  { i: 'password', x: 8, y: 5, w: 4, h: 3 },
  { i: 'countdown', x: 0, y: 10, w: 6, h: 4 },
  { i: 'converter', x: 0, y: 7, w: 4, h: 3 },
  { i: 'health', x: 4, y: 8, w: 4, h: 2 },
  { i: 'cron', x: 0, y: 14, w: 12, h: 4 },
  { i: 'qq-avatar', x: 0, y: 18, w: 4, h: 4 },
  { i: 'kfc', x: 4, y: 18, w: 8, h: 4 },
  { i: 'ip-lookup', x: 4, y: 22, w: 4, h: 5 },
  { i: 'phone-lookup', x: 8, y: 22, w: 4, h: 4 },
  { i: 'memos', x: 0, y: 0, w: 8, h: 5 },
  { i: 'world-clock', x: 8, y: 8, w: 4, h: 2 },
  { i: 'clock-display', x: 0, y: 22, w: 4, h: 4 },
  { i: 'todos', x: 8, y: 0, w: 4, h: 5 },
  {
    i: 'group#1',
    x: 6,
    y: 10,
    w: 6,
    h: 4,
    children: ['qr-generator', 'qr-decoder'],
    activeId: 'qr-generator',
  },
]

const INFO_LAYOUT: ToolLayoutItem[] = [
  { i: '60s', x: 0, y: 0, w: 7, h: 6 },
  { i: 'bili', x: 0, y: 6, w: 4, h: 3 },
  { i: 'toutiao', x: 0, y: 9, w: 4, h: 3 },
  { i: 'history', x: 4, y: 6, w: 8, h: 6 },
  { i: 'douban', x: 0, y: 12, w: 6, h: 6 },
  { i: 'epic-games', x: 6, y: 12, w: 6, h: 3 },
  {
    i: 'group#1',
    x: 6,
    y: 15,
    w: 6,
    h: 3,
    children: ['it', 'ai'],
    activeId: 'it',
  },
  {
    i: 'group#2',
    x: 7,
    y: 0,
    w: 5,
    h: 6,
    children: ['douyin', 'rednote', 'zhihu', 'baidu', 'weibo'],
    activeId: 'douyin',
  },
]

const WORK_HIDDEN = [
  '60s',
  'weibo',
  'zhihu',
  'douyin',
  'bili',
  'baidu',
  'rednote',
  'toutiao',
  'history',
  'it',
  'ai',
  'douban',
  'epic-games',
]

const INFO_HIDDEN = [
  'quote',
  'weather',
  'password',
  'countdown',
  'converter',
  'health',
  'cron',
  'world-clock',
  'clock-display',
  'qr-generator',
  'qr-decoder',
  'qq-avatar',
  'kfc',
  'memos',
  'todos',
  'ip-lookup',
  'phone-lookup',
]

export function createDefaultToolPages(): ToolPageData[] {
  return [
    {
      id: 'page-1',
      title: '工作页',
      layout: WORK_LAYOUT.map((item) => ({
        ...item,
        ...(item.children ? { children: [...item.children] } : {}),
      })),
      hidden: [...WORK_HIDDEN],
    },
    {
      id: 'page-2',
      title: '资讯页',
      layout: INFO_LAYOUT.map((item) => ({
        ...item,
        ...(item.children ? { children: [...item.children] } : {}),
      })),
      hidden: [...INFO_HIDDEN],
    },
  ]
}

export function createDefaultToolCards(): Record<string, ToolCardConfig> {
  return {
    'world-clock': {
      type: 'world-clock',
      data: { view: 'focus' },
      v: 1,
    },
  }
}
