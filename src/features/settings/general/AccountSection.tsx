import { Button } from '@/components/ui/button'
import {
  SettingsCard,
  SettingsRow,
  SettingsRowList,
} from '@/components/settings/SettingsSection'
import { useAccount } from '@/store/account-store'
import { useI18n } from '@/lib/i18n'

export function AccountSection() {
  const { status, user, setAccountOpen } = useAccount()
  const { t } = useI18n()

  return (
    <SettingsCard>
      <SettingsRowList>
        <SettingsRow
          label={status === 'authed' && user ? user.displayName : t('settingsPanels.localMode')}
          description={
            status === 'authed' && user
              ? user.email
              : t('settingsPanels.localModeDescription')
          }
        >
          <Button
            variant="secondary"
            size="sm"
            className="h-11 px-4 sm:h-8 sm:px-3"
            onClick={() => setAccountOpen(true)}
          >
            {status === 'authed' ? t('settingsPanels.manageCloud') : t('settingsPanels.loginRegister')}
          </Button>
        </SettingsRow>
      </SettingsRowList>
    </SettingsCard>
  )
}
