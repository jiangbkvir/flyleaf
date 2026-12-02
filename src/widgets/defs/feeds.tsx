import { Flame, History, Newspaper } from 'lucide-react'
import { SIXTY_FEEDS } from '@/lib/api/sixty'
import { defineWidget } from '@/widgets/define-widget'
import { DailyWidgetBody } from './feeds/daily-body'
import { FeedWidgetBody } from './feeds/feed-body'

export const widgets = SIXTY_FEEDS.map((feed, index) =>
  defineWidget({
    id: feed.id,
    title: feed.label,
    description: feed.kind === 'daily' ? '每天一分钟，了解天下事' : '60s API 实时资讯',
    icon: feed.kind === 'history' ? History : feed.kind === 'hot' ? Flame : Newspaper,
    category: '资讯',
    order: 10 + index * 10,
    autoAdd: feed.kind !== 'hot',
    size:
      feed.kind === 'daily'
        ? { w: 12, h: 4 }
        : feed.kind === 'hot'
          ? { w: 4, h: 3 }
          : { w: 6, h: 4 },
    maxRows: feed.kind === 'daily' ? 5 : 6,
    Body: feed.kind === 'daily' ? DailyWidgetBody : () => <FeedWidgetBody feed={feed} />,
  }),
)
