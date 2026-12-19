import { toast } from 'sonner'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { LOCALE_LABELS, SUPPORTED_LOCALES, useI18n } from '@/lib/i18n'
import type { LocalePreference } from '@/types'

export function LanguageSettings() {
  const { locale, preference, switching, setPreference, t } = useI18n()

  async function changePreference(value: string) {
    const next = value as LocalePreference
    if (next === preference) return
    const applied = await setPreference(next)
    if (!applied) toast.error(t('settings.language.failed'))
  }

  return (
    <SettingsSection
      title={t('settings.language.title')}
      description={t('settings.language.description')}
    >
      <label className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--line)] bg-tile/50 px-4 py-3">
        <span className="text-sm font-medium text-fg">
          {t('settings.language.label')}
          {switching ? (
            <span className="ml-2 text-xs font-normal text-fg-subtle" role="status">
              {t('settings.language.switching')}
            </span>
          ) : null}
        </span>
        <Select value={preference} onValueChange={changePreference} disabled={switching}>
          <SelectTrigger className="w-48" aria-label={t('settings.language.label')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="system">{t('settings.language.system')}</SelectItem>
            {SUPPORTED_LOCALES.map((supportedLocale) => (
              <SelectItem key={supportedLocale} value={supportedLocale}>
                {LOCALE_LABELS[supportedLocale]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>
      <span className="sr-only" aria-live="polite">{LOCALE_LABELS[locale]}</span>
    </SettingsSection>
  )
}
