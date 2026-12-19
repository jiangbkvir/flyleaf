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
import { localizedErrorMessage, useI18n } from '@/lib/i18n'

export function SixtyApiSection() {
  const { settings, updateQuote } = useApp()
  const { t } = useI18n()
  const [api, setApi] = useState(settings.quote?.api ?? DEFAULT_QUOTE_API)
  const [granting, setGranting] = useState(false)

  async function grantApiPermission() {
    if (granting) return
    if (!extensionHostPattern(api)) {
      toast.error(t('settingsPanels.sixtyApiInvalid'))
      return
    }
    setGranting(true)
    try {
      const granted = await requestExtensionHostPermission(api)
      if (granted) toast.success(t('settingsPanels.sixtyApiGranted'))
    } catch (error) {
      toast.error(
        localizedErrorMessage(
          error,
          t('settingsPanels.sixtyApiGrantFailed'),
        ),
      )
    } finally {
      setGranting(false)
    }
  }

  return (
    <SettingsCard>
      <SettingsRowList>
        <SettingsField
          label={t('settingsPanels.sixtyApiUrl')}
          htmlFor="settings-sixty-api"
          description={
            <>
              {t('settingsPanels.sixtyApiDefault')}
              <a
                href="https://github.com/vikiboss/60s"
                target="_blank"
                rel="noreferrer noopener"
                className="ml-1 text-accent hover:underline"
              >
                {t('settingsPanels.sixtyApiProject')}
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
                <span>{t('settingsPanels.sixtyApiPermissionHint')}</span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="h-11 shrink-0 sm:h-8"
                  onClick={() => void grantApiPermission()}
                  disabled={granting}
                >
                  <ShieldCheck className="size-3.5" />
                  {t('settingsPanels.grantDomain')}
                </Button>
              </div>
            </SettingsNotice>
          ) : null}
        </SettingsField>

        <SettingsRow
          label={t('settingsPanels.showQuoteInSearch')}
          description={t('settingsPanels.showQuoteInSearchDescription')}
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
