import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import { AccountDialogs } from './AccountDialogs'
import { Button } from '@/components/ui/button'
import { createExtensionAuthorization } from '@/lib/api/cloud'
import { useI18n } from '@/lib/i18n'
import { useAccount } from '@/store/account-store'

export function ExtensionAuthPage() {
  const { status, pending, setAccountOpen } = useAccount()
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const authorization = useMemo(() => {
    const params = new URLSearchParams(window.location.search)
    return {
      redirectUri: params.get('redirect_uri') ?? '',
      state: params.get('state') ?? '',
      codeChallenge: params.get('code_challenge') ?? '',
    }
  }, [])
  const validRequest =
    authorization.redirectUri.startsWith('https://') &&
    authorization.redirectUri.includes('.chromiumapp.org/') &&
    /^[A-Za-z0-9_-]{32,128}$/.test(authorization.state) &&
    /^[A-Za-z0-9_-]{43}$/.test(authorization.codeChallenge)

  useEffect(() => {
    if (status === 'anon') setAccountOpen(true)
  }, [setAccountOpen, status])

  async function authorize() {
    if (busy || !validRequest) return
    setBusy(true)
    try {
      const response = await createExtensionAuthorization(authorization)
      window.location.replace(response.redirectUrl)
    } catch (error) {
      setBusy(false)
      window.alert(
        error instanceof Error
          ? error.message
          : t('account.authPage.fallbackError'),
      )
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center px-5 py-12 text-fg">
      <section className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-panel/90 p-7 shadow-2xl backdrop-blur-xl">
        <div className="mb-5 flex size-11 items-center justify-center rounded-2xl bg-accent/15 text-accent">
          <ShieldCheck className="size-5" />
        </div>
        <h1 className="text-lg font-semibold">{t('account.authPage.title')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">
          {t('account.authPage.description')}
        </p>
        {!validRequest ? (
          <p className="mt-5 rounded-xl bg-red-500/10 p-3 text-xs text-red-500">
            {t('account.authPage.invalidRequest')}
          </p>
        ) : null}
        {status === 'loading' ? (
          <p className="mt-5 text-xs text-fg-subtle">
            {t('account.authPage.checking')}
          </p>
        ) : status === 'anon' ? (
          <Button className="mt-5 w-full" variant="secondary" onClick={() => setAccountOpen(true)}>
            {t('account.authPage.loginOrRegister')}{' '}
            <ArrowRight className="size-3.5" />
          </Button>
        ) : pending ? (
          <p className="mt-5 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
            {t('account.authPage.pending')}
          </p>
        ) : (
          <Button
            className="mt-5 w-full"
            onClick={() => void authorize()}
            disabled={busy || !validRequest}
          >
            {busy
              ? t('account.authPage.connecting')
              : t('account.authPage.authorize')}
          </Button>
        )}
      </section>
      <AccountDialogs />
    </main>
  )
}
