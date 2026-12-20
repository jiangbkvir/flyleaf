import { useMemo } from 'react'
import { useWidgetI18n } from '@/lib/i18n'
import { TodosTab } from '@/widgets/kit/board/TodosTab'
import { createMessageTranslator } from '@/widgets/i18n/meta'
import type zhCNMessages from './i18n/zh-CN'

export default function TodosBody() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('todos')
  const translate = useMemo(() => createMessageTranslator(t), [t])
  return (
    <div className="h-full min-h-0">
      <TodosTab translate={translate} />
    </div>
  )
}
