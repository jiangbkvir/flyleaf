import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { AppProvider } from '@/store/app-store'
import { AccountProvider } from '@/store/account-store'
import { PublicPage } from '@/features/public/PublicPage'
import { STATIC_MODE } from '@/lib/runtime'

function Root() {
  const publicMatch = STATIC_MODE
    ? null
    : window.location.pathname.match(/^\/u\/([a-z0-9-]+)\/?$/i)

  if (publicMatch) {
    return <PublicPage slug={publicMatch[1].toLowerCase()} />
  }

  return (
    <AppProvider>
      <AccountProvider>
        <App />
      </AccountProvider>
    </AppProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
