import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { Root } from '@/app/Root'
import { loadLocaleBundle } from '@/app/load-locale'
import {
  FALLBACK_LOCALE,
  FALLBACK_LOCALE_BUNDLE,
} from '@/app/fallback-locale'
import { I18nProvider, resolveLocale } from '@/lib/i18n'
import { currentAppPath } from '@/lib/platform/navigation'
import { publicAsset, STATIC_MODE } from '@/lib/platform/runtime'
import { initializeLocalePreference } from '@/lib/storage/locale'

function isPublicRoute() {
  if (STATIC_MODE) return false
  return /^\/u\/[a-z0-9-]+\/?(?:tools)?\/?$/i.test(currentAppPath())
}

function followsVisitorLocale() {
  return (
    isPublicRoute() ||
    currentAppPath().replace(/\/+$/, '') ===
      publicAsset('/extension-auth').replace(/\/+$/, '')
  )
}

async function bootstrap() {
  const visitorRoute = followsVisitorLocale()
  const preference = initializeLocalePreference({
    persist: !visitorRoute,
    readStored: !visitorRoute,
  })
  const locale = resolveLocale(preference)
  document.documentElement.lang = locale
  const bundle = await loadLocaleBundle(locale)

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <I18nProvider
        initialLocale={locale}
        initialPreference={preference}
        initialBundle={bundle}
        loadBundle={loadLocaleBundle}
      >
        <Root />
      </I18nProvider>
    </StrictMode>,
  )
}

void bootstrap().catch((error) => {
  console.error('[i18n] bootstrap failed', error)
  document.documentElement.lang = FALLBACK_LOCALE
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <I18nProvider
        initialLocale={FALLBACK_LOCALE}
        initialPreference={FALLBACK_LOCALE}
        initialBundle={FALLBACK_LOCALE_BUNDLE}
        loadBundle={loadLocaleBundle}
      >
        <Root />
      </I18nProvider>
    </StrictMode>,
  )
})
