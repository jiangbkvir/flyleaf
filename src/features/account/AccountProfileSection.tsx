import { useEffect, useState } from 'react'
import { KeyRound, Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useI18n } from '@/lib/i18n'
import { useAccount } from '@/store/account-store'

export function AccountProfileSection() {
  const { user, saveAccount } = useAccount()
  const { t } = useI18n()
  const [name, setName] = useState(user?.displayName ?? '')
  const [accountBusy, setAccountBusy] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')

  useEffect(() => {
    if (user) setName(user.displayName)
  }, [user])

  async function onSaveAccount() {
    setAccountBusy(true)
    try {
      await saveAccount({
        displayName: name,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      })
      setCurrentPassword('')
      setNewPassword('')
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t('account.profile.saveFailed'),
      )
    } finally {
      setAccountBusy(false)
    }
  }

  return (
    <details className="group rounded-2xl border border-[var(--line)] p-4">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-fg">
        <ShieldCheck className="size-4 text-fg-muted" />
        {t('account.profile.title')}
      </summary>
      <div className="mt-3 space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="account-display-name">{t('account.profile.name')}</Label>
          <Input
            id="account-display-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={32}
          />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="account-current-password">
              {t('account.profile.currentPassword')}
            </Label>
            <Input
              id="account-current-password"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              placeholder={t('account.profile.currentPasswordPlaceholder')}
              autoComplete="current-password"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="account-new-password">
              {t('account.profile.newPassword')}
            </Label>
            <Input
              id="account-new-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder={t('account.profile.newPasswordPlaceholder')}
              autoComplete="new-password"
            />
          </div>
        </div>
        <Button
          size="sm"
          variant="secondary"
          className="w-full"
          onClick={onSaveAccount}
          disabled={accountBusy}
        >
          {accountBusy ? <Loader2 className="size-3.5 animate-spin" /> : <KeyRound className="size-3.5" />}
          {t('account.profile.save')}
        </Button>
      </div>
    </details>
  )
}
