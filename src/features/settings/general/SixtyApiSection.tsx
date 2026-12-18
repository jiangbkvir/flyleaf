import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  SettingsCard,
  SettingsField,
  SettingsNotice,
  SettingsRow,
  SettingsRowList,
} from '@/components/settings/SettingsSection'
import { Switch } from '@/components/ui/switch'
import { DEFAULT_QUOTE_API } from '@/lib/api/quote'
import {
  extensionHostPattern,
  requestExtensionHostPermission,
} from '@/lib/platform/extension-permissions'
import { IS_EXTENSION_BUILD } from '@/lib/platform/runtime'
import { useApp } from '@/store/app-store'

export function SixtyApiSection() {
  const { settings, updateQuote } = useApp()
  const [api, setApi] = useState(settings.quote?.api ?? DEFAULT_QUOTE_API)
  const [granting, setGranting] = useState(false)

  async function grantApiPermission() {
    if (granting) return
    if (!extensionHostPattern(api)) {
      toast.error('请输入 HTTPS 地址，或本机 localhost 地址')
      return
    }
    setGranting(true)
    try {
      const granted = await requestExtensionHostPermission(api)
      if (granted) toast.success('已授权该接口域名')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '接口域名授权失败')
    } finally {
      setGranting(false)
    }
  }

  return (
    <SettingsCard>
      <SettingsRowList>
        <SettingsField
          label="60s API 地址"
          htmlFor="settings-sixty-api"
          description={
            <>
              默认为 api.diaomao.icu，可替换为自建 60s 实例地址。
              <a
                href="https://github.com/vikiboss/60s"
                target="_blank"
                rel="noreferrer noopener"
                className="ml-1 text-accent hover:underline"
              >
                开源项目地址
              </a>
            </>
          }
        >
          <Input
            id="settings-sixty-api"
            value={api}
            onChange={(event) => setApi(event.target.value)}
            placeholder={DEFAULT_QUOTE_API}
            spellCheck={false}
            className="h-11"
            onBlur={() => updateQuote({ api })}
          />
          {IS_EXTENSION_BUILD ? (
            <SettingsNotice>
              <div className="flex items-center justify-between gap-3">
                <span>自定义域名仅在点击授权后访问。</span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="h-11 shrink-0 sm:h-8"
                  onClick={() => void grantApiPermission()}
                  disabled={granting}
                >
                  <ShieldCheck className="size-3.5" />
                  授权域名
                </Button>
              </div>
            </SettingsNotice>
          ) : null}
        </SettingsField>

        <SettingsRow
          label="搜索框显示每日一言"
          description="关闭后搜索框恢复显示默认提示语。"
        >
          <Switch
            checked={settings.quote?.showInSearch !== false}
            onCheckedChange={(checked) => updateQuote({ showInSearch: checked })}
          />
        </SettingsRow>
      </SettingsRowList>
    </SettingsCard>
  )
}
