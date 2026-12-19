import type { SupportedLocale } from '@/types'
import type { MessageCatalog } from './types'

type Loader = () => Promise<{ default: MessageCatalog }>

const loaders: Record<SupportedLocale, Loader> = {
  'zh-CN': () => import('./messages/zh-CN'),
  'zh-TW': () => import('./messages/zh-TW'),
  'en-US': () => import('./messages/en-US'),
  'ja-JP': () => import('./messages/ja-JP'),
}

export async function loadCoreMessages(locale: SupportedLocale) {
  return (await loaders[locale]()).default
}
