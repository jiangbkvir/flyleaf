import { useEffect, useState } from 'react'
import { AppProvider } from '@/store/app-store'
import { AccountProvider } from '@/store/account-store'
import { BackgroundLayer } from '@/features/wallpaper'
import { PublicPage } from '@/features/public'
import { ToolsPage } from '@/features/tools'
import { ExtensionAuthPage } from '@/features/account'
import { publicAsset, STATIC_MODE } from '@/lib/platform/runtime'
import { NAVIGATE_EVENT } from '@/lib/platform/navigation'
import HomePage from './HomePage'

function isToolsPath(pathname: string) {
  const tools = publicAsset('/tools').replace(/\/+$/, '')
  const path = pathname.replace(/\/+$/, '')
  return path === tools || path === `${tools}/`
}

function isExtensionAuthPath(pathname: string) {
  return pathname.replace(/\/+$/, '') === '/extension-auth'
}

export function Root() {
  const [pathname, setPathname] = useState(() => window.location.pathname)

  useEffect(() => {
    const sync = () => {
      setPathname(window.location.pathname)
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('popstate', sync)
    window.addEventListener(NAVIGATE_EVENT, sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener(NAVIGATE_EVENT, sync)
    }
  }, [])

  const publicMatch = STATIC_MODE
    ? null
    : pathname.match(/^\/u\/([a-z0-9-]+)\/?(tools)?\/?$/i)

  if (publicMatch) {
    return (
      <PublicPage
        slug={publicMatch[1].toLowerCase()}
        view={publicMatch[2] ? 'tools' : 'home'}
      />
    )
  }

  return (
    <AppProvider>
      <AccountProvider>
        <div className="relative isolate min-h-svh">
          <BackgroundLayer />
          {isExtensionAuthPath(pathname) ? (
            <ExtensionAuthPage />
          ) : isToolsPath(pathname) ? (
            <ToolsPage />
          ) : (
            <HomePage />
          )}
        </div>
      </AccountProvider>
    </AppProvider>
  )
}
