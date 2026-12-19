import {
  SettingsCard,
  SettingsRow,
  SettingsRowList,
} from '@/components/settings/SettingsSection'
import { Switch } from '@/components/ui/switch'
import { useApp } from '@/store/app-store'
import { useI18n } from '@/lib/i18n'

export function SearchBehaviourSection() {
  const { settings, updateSearch } = useApp()
  const { t } = useI18n()

  return (
    <SettingsCard>
      <SettingsRowList>
        <SettingsRow
          label={t('settingsPanels.showEngineName')}
          description={t('settingsPanels.showEngineNameDescription')}
        >
          <Switch
            checked={settings.search.showEngineName === true}
            onCheckedChange={(checked) => updateSearch({ showEngineName: checked })}
          />
        </SettingsRow>
        <SettingsRow
          label={t('settingsPanels.openInNewTab')}
          description={t('settingsPanels.openInNewTabDescription')}
        >
          <Switch
            checked={settings.search.openInNewTab}
            onCheckedChange={(checked) => updateSearch({ openInNewTab: checked })}
          />
        </SettingsRow>
      </SettingsRowList>
    </SettingsCard>
  )
}
