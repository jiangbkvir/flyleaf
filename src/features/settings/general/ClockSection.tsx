import {
  SettingsCard,
  SettingsRow,
  SettingsRowList,
} from '@/components/settings/SettingsSection'
import { SegmentedControl } from '@/components/SegmentedControl'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { DEFAULT_DATE_FORMAT } from '@/config/clock'
import { useApp } from '@/store/app-store'
import type { ClockDateFormat, ClockTemplate } from '@/types'
import { useI18n } from '@/lib/i18n'

export function ClockSection() {
  const { settings, updateClock } = useApp()
  const { t } = useI18n()
  const { clock } = settings
  const dateFormats = [
    'monthDay',
    'cn',
    'dash',
    'slash',
    'compact',
  ] as const

  return (
    <SettingsCard>
      <SettingsRowList>
        <SettingsRow label={t('settingsPanels.showTime')}>
          <Switch
            checked={clock.showTime}
            onCheckedChange={(checked) => updateClock({ showTime: checked })}
          />
        </SettingsRow>
        <SettingsRow
          label={t('settingsPanels.timeCard')}
          description={t('settingsPanels.timeCardDescription')}
        >
          <SegmentedControl<ClockTemplate>
            value={clock.template ?? 'card'}
            onChange={(value) => updateClock({ template: value })}
            options={[
              { value: 'card', label: t('settingsPanels.cardStyle') },
              { value: 'plain', label: t('settingsPanels.plainStyle') },
            ]}
            className="w-32"
          />
        </SettingsRow>
        <SettingsRow
          label={t('settingsPanels.clockFullscreenShortcut')}
          description={t('settingsPanels.clockFullscreenShortcutDescription')}
        >
          <Switch
            aria-label={t('settingsPanels.clockFullscreenShortcut')}
            checked={clock.showClockFullscreenShortcut !== false}
            onCheckedChange={(checked) =>
              updateClock({ showClockFullscreenShortcut: checked })
            }
          />
        </SettingsRow>
        <SettingsRow label={t('settingsPanels.showDate')}>
          <Switch
            checked={clock.showDate}
            onCheckedChange={(checked) => updateClock({ showDate: checked })}
          />
        </SettingsRow>
        <SettingsRow
          label={t('settingsPanels.dateFormat')}
          description={t('settingsPanels.dateFormatDescription')}
        >
          <Select
            value={clock.dateFormat ?? DEFAULT_DATE_FORMAT}
            onValueChange={(value) =>
              updateClock({ dateFormat: value as ClockDateFormat })
            }
          >
            <SelectTrigger className="h-9 w-44 text-xs" aria-label={t('settingsPanels.selectDateFormat')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {dateFormats.map((value) => (
                <SelectItem
                  key={value}
                  value={value}
                  title={t(`clockFormats.${value}.example`)}
                >
                  {t(`clockFormats.${value}.label`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>
        <SettingsRow
          label={t('settingsPanels.showLunar')}
          description={t('settingsPanels.showLunarDescription')}
        >
          <Switch
            checked={clock.showLunar !== false}
            onCheckedChange={(checked) => updateClock({ showLunar: checked })}
          />
        </SettingsRow>
        <SettingsRow label={t('settingsPanels.showWeekday')}>
          <Switch
            checked={clock.showWeekday}
            onCheckedChange={(checked) => updateClock({ showWeekday: checked })}
          />
        </SettingsRow>
        <SettingsRow label={t('settingsPanels.showSeconds')}>
          <Switch
            checked={clock.showSeconds}
            onCheckedChange={(checked) => updateClock({ showSeconds: checked })}
          />
        </SettingsRow>
        <SettingsRow label={t('settingsPanels.hour12')}>
          <Switch
            checked={clock.hour12}
            onCheckedChange={(checked) => updateClock({ hour12: checked })}
          />
        </SettingsRow>
      </SettingsRowList>
    </SettingsCard>
  )
}
