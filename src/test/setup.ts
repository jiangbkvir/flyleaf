import '@testing-library/jest-dom/vitest'
import zhCNMessages from '@/lib/i18n/messages/zh-CN'
import { installFallbackI18n } from '@/lib/i18n/provider'
import widgetMessages from '@/widgets/i18n/zh-CN'

installFallbackI18n('zh-CN', {
  messages: zhCNMessages,
  widgetMessages,
})

if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList
}
