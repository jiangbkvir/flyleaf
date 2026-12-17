/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STATIC_MODE?: string
  readonly VITE_BASE_PATH?: string
  readonly VITE_EXTENSION_BUILD?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

interface TurnstileWidgetOptions {
  sitekey: string
  theme?: 'auto' | 'light' | 'dark'
  callback?: (token: string) => void
  'expired-callback'?: () => void
  'error-callback'?: () => void
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileWidgetOptions) => string
  reset: (widgetId?: string) => void
  remove: (widgetId?: string) => void
}

interface Window {
  turnstile?: TurnstileApi
}
