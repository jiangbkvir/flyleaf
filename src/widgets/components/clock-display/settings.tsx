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
import { useWidgetCard } from '@/widgets/kit/card-context'

const TONE_OPTIONS = [
  { value: 'dark', label: '深色' },
  { value: 'light', label: '浅色' },
] as const

export default function ClockDisplaySettings() {
  const { data, update } = useWidgetCard(CLOCK_DISPLAY_DEFAULTS)
  const theme = isClockDisplayTheme(data.theme) ? data.theme : 'default'
  const tone = data.fullscreenTone === 'light' ? 'light' : 'dark'

  return (
    <div className="space-y-5">
      <SettingsSection
        title="时钟主题"
        description="选择卡片的数字、翻页、指针或待机样式。"
      >
        <Select
          value={theme}
          onValueChange={(value) => {
            if (isClockDisplayTheme(value)) update({ theme: value })
          }}
        >
          <SelectTrigger aria-label="选择时钟主题">
            <SelectValue placeholder="选择主题" />
          </SelectTrigger>
          <SelectContent>
            {CLOCK_DISPLAY_THEMES.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SettingsSection>

      <SettingsSection title="显示内容">
        <SettingsRow
          label="显示日期"
          description="在卡片预览和全屏中显示完整日期与星期。"
        >
          <Switch
            checked={data.showDate !== false}
            aria-label="显示日期"
            onCheckedChange={(showDate) => update({ showDate })}
          />
        </SettingsRow>
        <SettingsRow
          label="显示秒"
          description="在时间后显示秒数；指针主题会同时显示秒针。"
        >
          <Switch
            checked={data.showSeconds === true}
            aria-label="显示秒"
            onCheckedChange={(showSeconds) => update({ showSeconds })}
          />
        </SettingsRow>
        <SettingsRow
          label="12 小时制"
          description="关闭后使用 24 小时制；指针表盘始终为 12 小时。"
        >
          <Switch
            checked={data.hour12 === true}
            aria-label="使用 12 小时制"
            onCheckedChange={(hour12) => update({ hour12 })}
          />
        </SettingsRow>
      </SettingsSection>

      <SettingsSection
        title="全屏明暗"
        description="统一控制卡片预览与沉浸式全屏的明暗，不改变应用主题。"
      >
        <SegmentedControl
          value={tone}
          options={TONE_OPTIONS.map((option) => ({ ...option }))}
          onChange={(fullscreenTone) => update({ fullscreenTone })}
        />
      </SettingsSection>
    </div>
  )
}
