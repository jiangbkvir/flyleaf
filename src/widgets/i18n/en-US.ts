import type { MessageTree } from '@/lib/i18n'
import { collectWidgetLocaleMessages } from './collect'

const modules = import.meta.glob<{ default: MessageTree }>(
  '../components/*/i18n/en-US.ts',
  { eager: true },
)

export default collectWidgetLocaleMessages(modules, 'en-US')
