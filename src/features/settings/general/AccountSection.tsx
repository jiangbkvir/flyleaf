import { Button } from '@/components/ui/button'
import {
  SettingsCard,
  SettingsRow,
  SettingsRowList,
} from '@/components/settings/SettingsSection'
import { useAccount } from '@/store/account-store'

export function AccountSection() {
  const { status, user, setAccountOpen } = useAccount()

  return (
    <SettingsCard>
      <SettingsRowList>
        <SettingsRow
          label={status === 'authed' && user ? user.displayName : '本机模式'}
          description={
            status === 'authed' && user
              ? user.email
              : '数据只保存在当前浏览器，无需注册即可使用'
          }
        >
          <Button
            variant="secondary"
            size="sm"
            className="h-11 px-4 sm:h-8 sm:px-3"
            onClick={() => setAccountOpen(true)}
          >
            {status === 'authed' ? '管理云端' : '登录 / 注册'}
          </Button>
        </SettingsRow>
      </SettingsRowList>
    </SettingsCard>
  )
}
