import {
  CLOCK_DISPLAY_DEFAULTS,
  CLOCK_DISPLAY_THEMES,
  isClockDisplayTheme,
} from '@/lib/model/widgets/clock-display'
import { SegmentedControl } from '@/components/SegmentedControl'
import { SettingsRow, SettingsSection } from '@/components/settings/SettingsSection'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useWidgetI18n } from '@/lib/i18n'
import { useWidgetCard } from '@/widgets/kit/card-context'
import type clockDisplayMessages from './i18n/zh-CN'

export default function ClockDisplaySettings() {
  const { data, update } = useWidgetCard(CLOCK_DISPLAY_DEFAULTS)
  const { t } = useWidgetI18n<typeof clockDisplayMessages>('clock-display')
  const theme = isClockDisplayTheme(data.theme) ? data.theme : 'default'
  const tone = data.fullscreenTone === 'light' ? 'light' : 'dark'

  return (
    <div className="space-y-5">
      <SettingsSection
        title={t('settings.themeSection')}
        description={t('settings.themeDescription')}
      >
        <Select
          value={theme}
          onValueChange={(value) => {
            if (isClockDisplayTheme(value)) update({ theme: value })
          }}
        >
          <SelectTrigger aria-label={t('settings.selectTheme')}>
            <SelectValue placeholder={t('settings.themePlaceholder')} />
          </SelectTrigger>
          <SelectContent>
            {CLOCK_DISPLAY_THEMES.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {t(`themes.${item.id}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SettingsSection>

      <SettingsSection title={t('settings.displaySection')}>
        <SettingsRow
          label={t('settings.showDate')}
          description={t('settings.showDateDescription')}
        >
          <Switch
            checked={data.showDate !== false}
            aria-label={t('settings.showDate')}
            onCheckedChange={(showDate) => update({ showDate })}
          />
        </SettingsRow>
        <SettingsRow
          label={t('settings.showSeconds')}
          description={t('settings.showSecondsDescription')}
        >
          <Switch
            checked={data.showSeconds === true}
            aria-label={t('settings.showSeconds')}
            onCheckedChange={(showSeconds) => update({ showSeconds })}
          />
        </SettingsRow>
        <SettingsRow
          label={t('settings.hour12')}
          description={t('settings.hour12Description')}
        >
          <Switch
            checked={data.hour12 === true}
            aria-label={t('settings.hour12Aria')}
            onCheckedChange={(hour12) => update({ hour12 })}
          />
        </SettingsRow>
      </SettingsSection>

      <SettingsSection
        title={t('settings.toneSection')}
        description={t('settings.toneDescription')}
      >
        <SegmentedControl
          value={tone}
          options={[
            { value: 'dark', label: t('settings.toneDark') },
            { value: 'light', label: t('settings.toneLight') },
          ]}
          onChange={(fullscreenTone) => update({ fullscreenTone })}
        />
      </SettingsSection>
    </div>
  )
}
