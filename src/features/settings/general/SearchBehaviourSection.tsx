import {
  SettingsCard,
  SettingsRow,
  SettingsRowList,
} from '@/components/settings/SettingsSection'
import { Switch } from '@/components/ui/switch'
import { useApp } from '@/store/app-store'

export function SearchBehaviourSection() {
  const { settings, updateSearch } = useApp()

  return (
    <SettingsCard>
      <SettingsRowList>
        <SettingsRow
          label="搜索框显示引擎名称"
          description="关闭后搜索框前只显示当前搜索引擎图标。"
        >
          <Switch
            checked={settings.search.showEngineName === true}
            onCheckedChange={(checked) => updateSearch({ showEngineName: checked })}
          />
        </SettingsRow>
        <SettingsRow label="新标签页打开结果" description="关闭后在当前页跳转到搜索结果。">
          <Switch
            checked={settings.search.openInNewTab}
            onCheckedChange={(checked) => updateSearch({ openInNewTab: checked })}
          />
        </SettingsRow>
      </SettingsRowList>
    </SettingsCard>
  )
}
