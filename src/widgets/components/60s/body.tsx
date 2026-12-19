import { useMemo } from 'react'
import { useWidgetI18n } from '@/lib/i18n'
import { DailyWidgetBody } from '@/widgets/kit/feeds/daily-body'
import { createMessageTranslator } from '@/widgets/i18n/meta'
import type zhCNMessages from './i18n/zh-CN'

export default function SixtySecondsBody() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('60s')
  const translate = useMemo(() => createMessageTranslator(t), [t])
  return <DailyWidgetBody translate={translate} />
}
