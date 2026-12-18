import { useEffect, useState } from 'react'
import { KeyRound, Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAccount } from '@/store/account-store'

export function AccountProfileSection() {
  const { user, saveAccount } = useAccount()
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
      toast.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setAccountBusy(false)
    }
  }

  return (
    <details className="group rounded-2xl border border-[var(--line)] p-4">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-fg">
        <ShieldCheck className="size-4 text-fg-muted" />
        账户信息
      </summary>
      <div className="mt-3 space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="account-display-name">昵称</Label>
          <Input
            id="account-display-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={32}
          />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="account-current-password">当前密码</Label>
            <Input
              id="account-current-password"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              placeholder="仅修改密码时填写"
              autoComplete="current-password"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="account-new-password">新密码</Label>
            <Input
              id="account-new-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="至少 8 个字符"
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
          保存账户信息
        </Button>
      </div>
    </details>
  )
}
