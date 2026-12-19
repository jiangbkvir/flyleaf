import type { MessageTree } from '@/lib/i18n'
import { collectWidgetLocaleMessages } from './collect'

const modules = import.meta.glob<{ default: MessageTree }>(
  '../components/*/i18n/ja-JP.ts',
  { eager: true },
)

export default collectWidgetLocaleMessages(modules, 'ja-JP')
