import { useMemo } from 'react'
import { useWidgetI18n } from '@/lib/i18n'
import { MemosTab } from '@/widgets/kit/board/MemosTab'
import { createMessageTranslator } from '@/widgets/i18n/meta'
import type zhCNMessages from './i18n/zh-CN'

export default function MemosBody() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('memos')
  const translate = useMemo(() => createMessageTranslator(t), [t])
  return (
    <div className="h-full min-h-0">
      <MemosTab translate={translate} />
    </div>
  )
}
