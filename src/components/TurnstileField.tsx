import { useEffect, useRef, useState } from 'react'
import { useI18n } from '@/lib/i18n'

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
const SCRIPT_ID = 'cf-turnstile-script'

export function TurnstileField({
  onToken,
}: {
  onToken: (token: string) => void
}) {
  const { t } = useI18n()
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetRef = useRef<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const siteKey = SITE_KEY ?? ''
    if (!siteKey) return
    let cancelled = false

    function renderWidget() {
      if (cancelled || !containerRef.current || !window.turnstile) return
      if (widgetRef.current) return
      widgetRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme: document.documentElement.dataset.scheme === 'dark' ? 'dark' : 'light',
        callback: (token) => onToken(token),
        'expired-callback': () => onToken(''),
        'error-callback': () => {
          onToken('')
          setFailed(true)
        },
      })
    }

    function ensureScript() {
      if (window.turnstile) {
        renderWidget()
        return
      }
      let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null
      if (!script) {
        script = document.createElement('script')
        script.id = SCRIPT_ID
        script.src =
          'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        script.async = true
        script.defer = true
        document.head.appendChild(script)
      }
      script.addEventListener('load', renderWidget, { once: true })
      script.addEventListener('error', () => setFailed(true), { once: true })
    }

    ensureScript()
    return () => {
      cancelled = true
      if (widgetRef.current && window.turnstile) {
        window.turnstile.remove(widgetRef.current)
        widgetRef.current = null
      }
    }
  }, [onToken])

  if (!SITE_KEY) return null

  return (
    <div className="space-y-1.5">
      <div ref={containerRef} className="min-h-[65px]" />
      {failed ? (
        <p className="text-[11px] text-amber-600 dark:text-amber-400">
          {t('components.turnstile.failed')}
        </p>
      ) : null}
    </div>
  )
}
