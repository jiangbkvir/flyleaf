import { SettingsRow, SettingsSection } from '@/components/settings/SettingsSection'
import { SegmentedControl } from '@/components/SegmentedControl'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { DATE_FORMAT_OPTIONS, DEFAULT_DATE_FORMAT } from '@/config/clock'
import { useApp } from '@/store/app-store'
import type { ClockDateFormat, ClockTemplate } from '@/types'

export function ClockSection() {
  const { settings, updateClock } = useApp()
  const { clock } = settings

  return (
    <SettingsSection
      title="时钟与日期"
      description="显示在搜索框上方，日期格式与农历均可独立配置。"
    >
      <div className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] px-3">
        <SettingsRow label="显示时间">
          <Switch
            checked={clock.showTime}
            onCheckedChange={(checked) => updateClock({ showTime: checked })}
          />
        </SettingsRow>
        <SettingsRow label="时间卡片" description="为时钟与日期单独显示磨砂卡片背景。">
          <SegmentedControl<ClockTemplate>
            value={clock.template ?? 'card'}
            onChange={(value) => updateClock({ template: value })}
            options={[
              { value: 'card', label: '卡片' },
              { value: 'plain', label: '无卡片' },
            ]}
            className="w-32"
          />
        </SettingsRow>
        <SettingsRow
          label="主页快捷全屏时钟"
          description="在主页右上角显示时钟按钮，点击直接进入全屏显示。"
        >
          <Switch
            aria-label="显示主页快捷全屏时钟"
            checked={clock.showClockFullscreenShortcut !== false}
            onCheckedChange={(checked) =>
              updateClock({ showClockFullscreenShortcut: checked })
            }
          />
        </SettingsRow>
        <SettingsRow label="显示日期">
          <Switch
            checked={clock.showDate}
            onCheckedChange={(checked) => updateClock({ showDate: checked })}
          />
        </SettingsRow>
        <SettingsRow label="日期格式" description="支持 YYYYMMDD 等常用写法。">
          <Select
            value={clock.dateFormat ?? DEFAULT_DATE_FORMAT}
            onValueChange={(value) =>
              updateClock({ dateFormat: value as ClockDateFormat })
            }
          >
            <SelectTrigger className="h-9 w-44 text-xs" aria-label="选择日期格式">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {DATE_FORMAT_OPTIONS.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  title={option.example}
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>
        <SettingsRow label="显示农历" description="在日期下方显示农历年月日。">
          <Switch
            checked={clock.showLunar !== false}
            onCheckedChange={(checked) => updateClock({ showLunar: checked })}
          />
        </SettingsRow>
        <SettingsRow label="显示星期">
          <Switch
            checked={clock.showWeekday}
            onCheckedChange={(checked) => updateClock({ showWeekday: checked })}
          />
        </SettingsRow>
        <SettingsRow label="显示秒">
          <Switch
            checked={clock.showSeconds}
            onCheckedChange={(checked) => updateClock({ showSeconds: checked })}
          />
        </SettingsRow>
        <SettingsRow label="12 小时制">
          <Switch
            checked={clock.hour12}
            onCheckedChange={(checked) => updateClock({ hour12: checked })}
          />
        </SettingsRow>
      </div>
    </SettingsSection>
  )
}
