import { lazy, useEffect, useState } from 'react'
import { AppProvider } from '@/store/app-store'
import { AccountProvider } from '@/store/account-store'
import { MotionProvider } from '@/components/motion/MotionProvider'
import { AccountBackgroundLayer } from '@/features/wallpaper'
import { LazyBoundary } from '@/components/async/LazyBoundary'
import { publicAsset, STATIC_MODE } from '@/lib/platform/runtime'
import { currentAppPath, NAVIGATE_EVENT } from '@/lib/platform/navigation'
import HomePage from './HomePage'
import { useI18n } from '@/lib/i18n'

function loadPublicPage() {
  return import('@/features/public')
}

function loadToolsPage() {
  return import('@/features/tools')
}

function loadExtensionAuthPage() {
  return import('@/features/account')
}

const PublicPage = lazy(() =>
  loadPublicPage().then((module) => ({ default: module.PublicPage })),
)

const ToolsPage = lazy(() =>
  loadToolsPage().then((module) => ({ default: module.ToolsPage })),
)

const ExtensionAuthPage = lazy(() =>
  loadExtensionAuthPage().then((module) => ({ default: module.ExtensionAuthPage })),
)

function isToolsPath(route: string) {
  const tools = publicAsset('/tools').replace(/\/+$/, '')
  const path = route.replace(/\/+$/, '')
  return path === tools || path === `${tools}/`
}

function isExtensionAuthPath(route: string) {
  return route.replace(/\/+$/, '') === publicAsset('/extension-auth').replace(/\/+$/, '')
}

export function Root() {
  const { t } = useI18n()
  const [route, setRoute] = useState(currentAppPath)

  useEffect(() => {
    const sync = () => {
      setRoute(currentAppPath())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    window.addEventListener(NAVIGATE_EVENT, sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
      window.removeEventListener(NAVIGATE_EVENT, sync)
    }
  }, [])

  const publicMatch = STATIC_MODE
    ? null
    : route.match(/^\/u\/([a-z0-9-]+)\/?(tools)?\/?$/i)

  if (publicMatch) {
    return (
      <MotionProvider>
        <LazyBoundary label={t('routes.publicHome')} resetKey={route}>
          <PublicPage
            slug={publicMatch[1].toLowerCase()}
            view={publicMatch[2] ? 'tools' : 'home'}
          />
        </LazyBoundary>
      </MotionProvider>
    )
  }

  const page = isExtensionAuthPath(route) ? (
    <LazyBoundary label={t('routes.extensionAuth')} resetKey={route}>
      <ExtensionAuthPage />
    </LazyBoundary>
  ) : isToolsPath(route) ? (
    <LazyBoundary label={t('routes.tools')} resetKey={route}>
      <ToolsPage />
    </LazyBoundary>
  ) : (
    <HomePage onPrefetchTools={() => void loadToolsPage()} />
  )

  return (
    <MotionProvider>
      <AppProvider>
        <AccountProvider>
          <div className="relative isolate min-h-svh">
            <AccountBackgroundLayer />
            {page}
          </div>
        </AccountProvider>
      </AppProvider>
    </MotionProvider>
  )
}
