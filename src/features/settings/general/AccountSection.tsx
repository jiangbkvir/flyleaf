import { Cloud } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { useAccount } from '@/store/account-store'

export function AccountSection() {
  const { status, user, setAccountOpen } = useAccount()

  return (
    <SettingsSection
      title="账户与云端"
      description="登录只用于多设备同步与公开主页；不登录也能完整使用本地全部功能。"
    >
      <div className="flex items-center gap-3 rounded-xl border border-[var(--line)] px-3 py-3">
        <span className="accent-soft flex size-9 shrink-0 items-center justify-center rounded-[11px]">
          <Cloud className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-medium text-fg">
            {status === 'authed' && user ? user.displayName : '本机模式'}
          </p>
          <p className="truncate text-[10px] text-fg-subtle">
            {status === 'authed' && user
              ? user.email
              : '数据只保存在当前浏览器，无需注册即可使用'}
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setAccountOpen(true)}>
          {status === 'authed' ? '管理云端' : '登录 / 注册'}
        </Button>
      </div>
    </SettingsSection>
  )
}
