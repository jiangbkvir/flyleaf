import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { AppProvider } from '@/store/app-store'
import { AccountProvider } from '@/store/account-store'
import { BackgroundLayer } from '@/features/wallpaper/BackgroundLayer'
import { PublicPage } from '@/features/public/PublicPage'
import ToolsPage from '@/features/tools/ToolsPage'
import { publicAsset, STATIC_MODE } from '@/lib/runtime'
import { NAVIGATE_EVENT } from '@/lib/navigation'

function isToolsPath(pathname: string) {
  const tools = publicAsset('/tools').replace(/\/+$/, '')
  const path = pathname.replace(/\/+$/, '')
  return path === tools || path === `${tools}/`
}

function Root() {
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
          {isToolsPath(pathname) ? <ToolsPage /> : <App />}
        </div>
      </AccountProvider>
    </AppProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
