import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import { AccountDialog } from './AccountDialog'
import { PendingDialog } from './PendingDialog'
import { Button } from '@/components/ui/button'
import { createExtensionAuthorization } from '@/lib/api/cloud'
import { useAccount } from '@/store/account-store'

export function ExtensionAuthPage() {
  const { status, pending, setAccountOpen } = useAccount()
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
      window.alert(error instanceof Error ? error.message : '授权失败，请稍后重试')
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center px-5 py-12 text-fg">
      <section className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-panel/90 p-7 shadow-2xl backdrop-blur-xl">
        <div className="mb-5 flex size-11 items-center justify-center rounded-2xl bg-accent/15 text-accent">
          <ShieldCheck className="size-5" />
        </div>
        <h1 className="text-lg font-semibold">连接扉页浏览器扩展</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">
          扩展只会通过你的扉页账户同步数据。授权令牌保存在浏览器扩展本地，可随时退出并撤销。
        </p>
        {!validRequest ? (
          <p className="mt-5 rounded-xl bg-red-500/10 p-3 text-xs text-red-500">
            授权请求无效，请从扉页扩展重新发起。
          </p>
        ) : null}
        {status === 'loading' ? (
          <p className="mt-5 text-xs text-fg-subtle">正在检查扉页账户…</p>
        ) : status === 'anon' ? (
          <Button className="mt-5 w-full" variant="secondary" onClick={() => setAccountOpen(true)}>
            登录或注册扉页账户 <ArrowRight className="size-3.5" />
          </Button>
        ) : pending ? (
          <p className="mt-5 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
            请先完成账户同步选择，再授权扩展。
          </p>
        ) : (
          <Button
            className="mt-5 w-full"
            onClick={() => void authorize()}
            disabled={busy || !validRequest}
          >
            {busy ? '正在连接…' : '授权并返回扩展'}
          </Button>
        )}
      </section>
      <AccountDialog />
      <PendingDialog />
    </main>
  )
}
