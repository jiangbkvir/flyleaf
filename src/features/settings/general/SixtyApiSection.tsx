import { Input } from '@/components/ui/input'
import { SettingsRow, SettingsSection } from '@/components/settings/SettingsSection'
import { Switch } from '@/components/ui/switch'
import { DEFAULT_QUOTE_API } from '@/lib/api/quote'
import { useApp } from '@/store/app-store'

export function SixtyApiSection() {
  const { settings, updateQuote } = useApp()

  return (
    <SettingsSection title="60sAPI" description="60sAPI 接口相关配置">
      <div className="rounded-xl border border-[var(--line)] px-3 py-3">
        <p className="text-[13px] font-medium text-fg">60s API 地址</p>
        <p className="text-[11px] text-fg-subtle">
          默认为 api.diaomao.icu，可替换为自建 60s 实例地址。
          <a
            href="https://github.com/vikiboss/60s"
            target="_blank"
            rel="noreferrer noopener"
            className="ml-1 text-accent hover:underline"
          >
            开源项目地址
          </a>
        </p>
        <Input
          key={settings.quote?.api ?? DEFAULT_QUOTE_API}
          defaultValue={settings.quote?.api ?? DEFAULT_QUOTE_API}
          placeholder={DEFAULT_QUOTE_API}
          spellCheck={false}
          className="mt-2"
          onBlur={(event) => updateQuote({ api: event.target.value })}
        />
      </div>
      <div className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] px-3">
        <SettingsRow
          label="搜索框显示每日一言"
          description="关闭后搜索框恢复显示默认提示语。"
        >
          <Switch
            checked={settings.quote?.showInSearch !== false}
            onCheckedChange={(checked) => updateQuote({ showInSearch: checked })}
          />
        </SettingsRow>
      </div>
    </SettingsSection>
  )
}
