import type { ReactNode } from 'react'
import {
  CalendarClock,
  CalendarDays,
  Clock3,
  CloudSun,
  Film,
  Flame,
  Gamepad2,
  HeartPulse,
  History,
  KeyRound,
  ListTodo,
  Newspaper,
  QrCode,
  Quote,
  Ruler,
  ScanLine,
  StickyNote,
} from 'lucide-react'
import { SIXTY_FEEDS } from '@/lib/sixty'
import type { ToolSize } from './layout'

export interface ToolCardMeta {
  id: string
  title: string
  icon: ReactNode
  size: ToolSize
  maxRows: number
  /** 内容型卡片（列表、长文本等）跟随可用高度伸展，避免截断后出现空白。 */
  fillHeight?: boolean
}

const FEED_META: ToolCardMeta[] = SIXTY_FEEDS.map((feed) => ({
  id: feed.id,
  title: feed.label,
  icon:
    feed.kind === 'history' ? (
      <History className="size-4" strokeWidth={1.9} />
    ) : feed.kind === 'hot' ? (
      <Flame className="size-4" strokeWidth={1.9} />
    ) : (
      <Newspaper className="size-4" strokeWidth={1.9} />
    ),
  size:
    feed.kind === 'daily'
      ? { w: 12, h: 4 }
      : feed.kind === 'hot'
        ? { w: 4, h: 3 }
        : { w: 6, h: 4 },
  maxRows: feed.kind === 'daily' ? 5 : 6,
}))

export const TOOL_CATALOG: ToolCardMeta[] = [
  ...FEED_META,
  {
    id: 'quote',
    title: '每日一言',
    icon: <Quote className="size-4" strokeWidth={1.9} />,
    size: { w: 4, h: 2 },
    maxRows: 3,
    fillHeight: true,
  },
  {
    id: 'weather',
    title: '天气',
    icon: <CloudSun className="size-4" strokeWidth={1.9} />,
    size: { w: 4, h: 4 },
    maxRows: 5,
    fillHeight: true,
  },
  {
    id: 'douban',
    title: '豆瓣电影推荐',
    icon: <Film className="size-4" strokeWidth={1.9} />,
    size: { w: 6, h: 5 },
    maxRows: 10,
    fillHeight: true,
  },
  {
    id: 'epic-games',
    title: 'Epic 免费游戏',
    icon: <Gamepad2 className="size-4" strokeWidth={1.9} />,
    size: { w: 6, h: 3 },
    maxRows: 5,
    fillHeight: true,
  },
  {
    id: 'password',
    title: '随机密码',
    icon: <KeyRound className="size-4" strokeWidth={1.9} />,
    size: { w: 4, h: 3 },
    maxRows: 4,
  },
  {
    id: 'countdown',
    title: '倒数日 · 节假日',
    icon: <CalendarDays className="size-4" strokeWidth={1.9} />,
    size: { w: 6, h: 5 },
    maxRows: 6,
    fillHeight: true,
  },
  {
    id: 'converter',
    title: '单位换算',
    icon: <Ruler className="size-4" strokeWidth={1.9} />,
    size: { w: 4, h: 4 },
    maxRows: 4,
  },
  {
    id: 'health',
    title: 'BMI · 体脂 · BMR',
    icon: <HeartPulse className="size-4" strokeWidth={1.9} />,
    size: { w: 4, h: 4 },
    maxRows: 4,
  },
  {
    id: 'cron',
    title: 'Cron 表达式',
    icon: <CalendarClock className="size-4" strokeWidth={1.9} />,
    size: { w: 6, h: 4 },
    maxRows: 5,
  },
  {
    id: 'world-clock',
    title: '世界时钟',
    icon: <Clock3 className="size-4" strokeWidth={1.9} />,
    size: { w: 4, h: 4 },
    maxRows: 10,
    fillHeight: true,
  },
  {
    id: 'qr-generator',
    title: '二维码生成',
    icon: <QrCode className="size-4" strokeWidth={1.9} />,
    size: { w: 4, h: 5 },
    maxRows: 6,
  },
  {
    id: 'qr-decoder',
    title: '二维码解析',
    icon: <ScanLine className="size-4" strokeWidth={1.9} />,
    size: { w: 4, h: 5 },
    maxRows: 6,
  },
  {
    id: 'memos',
    title: '备忘录',
    icon: <StickyNote className="size-4" strokeWidth={1.9} />,
    size: { w: 6, h: 6 },
    maxRows: 9,
    fillHeight: true,
  },
  {
    id: 'todos',
    title: '待办事项',
    icon: <ListTodo className="size-4" strokeWidth={1.9} />,
    size: { w: 6, h: 6 },
    maxRows: 9,
    fillHeight: true,
  },
]

export const TOOL_META_BY_ID = new Map(TOOL_CATALOG.map((meta) => [meta.id, meta]))
