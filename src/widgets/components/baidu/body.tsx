import { useMemo } from 'react'
import { useWidgetI18n } from '@/lib/i18n'
import { FeedWidgetBodyById } from '@/widgets/kit/feeds/feed-body'
import { createMessageTranslator } from '@/widgets/i18n/meta'
import type zhCNMessages from './i18n/zh-CN'

export default function BaiduBody() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('baidu')
  const translate = useMemo(() => createMessageTranslator(t), [t])
  return <FeedWidgetBodyById feedId="baidu" translate={translate} />
}
