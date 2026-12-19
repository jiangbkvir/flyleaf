import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { LocalePreference, SupportedLocale } from '@/types'
import { writeLocalePreference } from '@/lib/storage/locale'
import { resolveBrowserLocale, resolveLocale } from './locales'
import {
  createI18nRuntime,
  type I18nRuntime,
  type WidgetMessageMap,
} from './runtime'
import { translateMessage } from './translate'
import { setCurrentI18nRuntime } from './current'
import type {
  MessageCatalog,
  MessageKey,
  MessageTree,
  TranslationParams,
} from './types'

export interface LocaleBundle {
  messages: MessageCatalog
  widgetMessages: WidgetMessageMap
}

interface I18nContextValue extends I18nRuntime {
  preference: LocalePreference
  switching: boolean
  setPreference: (preference: LocalePreference) => Promise<boolean>
}

const I18nContext = createContext<I18nContextValue | null>(null)

const emptyMessages = {} as MessageCatalog
let fallback: I18nContextValue | null = null

export function installFallbackI18n(
  locale: SupportedLocale,
  bundle: LocaleBundle,
) {
  const runtime = createI18nRuntime(
    locale,
    bundle.messages,
    bundle.widgetMessages,
  )
  setCurrentI18nRuntime(runtime)
  fallback = {
    ...runtime,
    preference: locale,
    switching: false,
    setPreference: async () => false,
  }
}

export function I18nProvider({
  initialLocale,
  initialPreference,
  initialBundle,
  loadBundle,
  children,
}: {
  initialLocale: SupportedLocale
  initialPreference: LocalePreference
  initialBundle: LocaleBundle
  loadBundle: (locale: SupportedLocale) => Promise<LocaleBundle>
  children: ReactNode
}) {
  const [state, setState] = useState(() => {
    const runtime = createI18nRuntime(
      initialLocale,
      initialBundle.messages,
      initialBundle.widgetMessages,
    )
    setCurrentI18nRuntime(runtime)
    return {
      locale: initialLocale,
      preference: initialPreference,
      runtime,
      switching: false,
    }
  })
  const requestRef = useRef(0)
  const stateRef = useRef(state)
  stateRef.current = state

  const applyLocale = useCallback(
    async (locale: SupportedLocale, preference: LocalePreference) => {
      const request = requestRef.current + 1
      requestRef.current = request
      if (locale === stateRef.current.locale) {
        if (
          preference !== stateRef.current.preference ||
          !stateRef.current.runtime
        ) {
          setState((current) => ({ ...current, preference }))
        }
        return true
      }

      setState((current) => ({ ...current, switching: true }))
      try {
        const bundle = await loadBundle(locale)
        if (request !== requestRef.current) return false
        const runtime = createI18nRuntime(
          locale,
          bundle.messages,
          bundle.widgetMessages,
        )
        setCurrentI18nRuntime(runtime)
        setState({
          locale,
          preference,
          runtime,
          switching: false,
        })
        return true
      } catch {
        if (request === requestRef.current) {
          setState((current) => ({ ...current, switching: false }))
        }
        return false
      }
    },
    [loadBundle],
  )

  const setPreference = useCallback(
    async (preference: LocalePreference) => {
      const locale = resolveLocale(preference)
      const applied = await applyLocale(locale, preference)
      if (applied) writeLocalePreference(preference)
      return applied
    },
    [applyLocale],
  )

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = state.locale
    }
  }, [state.locale])

  useEffect(() => {
    if (state.preference !== 'system' || typeof window === 'undefined') return
    const onChange = () => {
      const locale = resolveBrowserLocale()
      if (locale !== stateRef.current.locale) {
        void applyLocale(locale, 'system')
      }
    }
    window.addEventListener('languagechange', onChange)
    return () => window.removeEventListener('languagechange', onChange)
  }, [applyLocale, state.preference])

  const value = useMemo<I18nContextValue>(
    () => ({
      ...state.runtime,
      preference: state.preference,
      switching: state.switching,
      setPreference,
    }),
    [setPreference, state.preference, state.runtime, state.switching],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext)
  if (context) return context
  if (fallback) return fallback
  fallback = {
    ...createI18nRuntime('zh-CN', emptyMessages),
    preference: 'zh-CN',
    switching: false,
    setPreference: async () => false,
  }
  return fallback
}

export function useWidgetI18n<T extends MessageTree>(widgetId: string) {
  const i18n = useI18n()
  const pack = i18n.widgetMessages[widgetId] as T | undefined
  const t = useCallback(
    (key: MessageKey<T>, params?: TranslationParams) =>
      translateMessage(pack, key, i18n.locale, params),
    [i18n.locale, pack],
  )
  return useMemo(
    () => ({ ...i18n, t, available: Boolean(pack) }),
    [i18n, pack, t],
  )
}
