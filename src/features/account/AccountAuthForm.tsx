import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { TurnstileField } from '@/components/TurnstileField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useI18n } from '@/lib/i18n'
import { useAccount } from '@/store/account-store'

export function AccountAuthForm() {
  const { login, register } = useAccount()
  const { t } = useI18n()
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [turnstileToken, setTurnstileToken] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    if (tab === 'register' && password !== confirmPassword) {
      toast.error(t('account.auth.passwordMismatch'))
      return
    }
    setBusy(true)
    try {
      if (tab === 'login') {
        await login({ email, password, turnstileToken })
        toast.success(t('account.auth.loginSuccess'))
      } else {
        await register({ email, password, displayName, turnstileToken })
        toast.success(t('account.auth.registerSuccess'))
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t('account.auth.fallbackError'),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Tabs value={tab} onValueChange={(value) => setTab(value as 'login' | 'register')}>
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="login">{t('account.auth.loginTab')}</TabsTrigger>
        <TabsTrigger value="register">{t('account.auth.registerTab')}</TabsTrigger>
      </TabsList>

      <form onSubmit={submit} className="mt-5 space-y-4">
        <TabsContent value="register" className="mt-0 space-y-1.5">
          <Label htmlFor="account-name">{t('account.auth.name')}</Label>
          <Input
            id="account-name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            placeholder={t('account.auth.namePlaceholder')}
            maxLength={32}
            autoComplete="nickname"
          />
        </TabsContent>

        <div className="space-y-1.5">
          <Label htmlFor="account-email">{t('account.auth.email')}</Label>
          <Input
            id="account-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="account-password">{t('account.auth.password')}</Label>
          <Input
            id="account-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={
              tab === 'register'
                ? t('account.auth.passwordRegisterPlaceholder')
                : t('account.auth.passwordLoginPlaceholder')
            }
            autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
            required
            minLength={tab === 'register' ? 8 : undefined}
          />
        </div>

        <TabsContent value="register" className="mt-0 space-y-1.5">
          <Label htmlFor="account-password-confirm">
            {t('account.auth.confirmPassword')}
          </Label>
          <Input
            id="account-password-confirm"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder={t('account.auth.confirmPasswordPlaceholder')}
            autoComplete="new-password"
            required
          />
        </TabsContent>

        <TurnstileField onToken={setTurnstileToken} />

        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : null}
          {tab === 'login'
            ? t('account.auth.login')
            : t('account.auth.createAccount')}
        </Button>

        <p className="text-center text-[10px] leading-relaxed text-fg-subtle">
          {t('account.auth.footnote')}
        </p>
      </form>
    </Tabs>
  )
}
