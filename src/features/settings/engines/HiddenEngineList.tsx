import { Eye, EyeOff } from 'lucide-react'
import { EngineIcon } from '@/components/EngineIcon'
import { SettingsRowList } from '@/components/settings/SettingsSection'
import type { SearchEngine } from '@/types'
import { useI18n } from '@/lib/i18n'
import { engineDisplayName } from '@/lib/model/search/engine-display'

export function HiddenEngineList({
  engines,
  onRestore,
}: {
  engines: SearchEngine[]
  onRestore: (id: string) => void
}) {
  const { t } = useI18n()

  return (
    <SettingsRowList>
      {engines.map((engine) => (
        <div
          key={engine.id}
          className="flex min-h-11 items-center gap-2.5 px-3.5 transition-colors hover:bg-tile/50"
        >
          <EyeOff className="size-3.5 shrink-0 text-fg-subtle" />
          <EngineIcon
            host={engine.host}
            name={engineDisplayName(t, engine)}
            color={engine.color}
            className="size-5"
          />
          <span className="min-w-0 flex-1 truncate text-[13px] text-fg-muted">
            {engineDisplayName(t, engine)}
          </span>
          <button
            type="button"
            onClick={() => onRestore(engine.id)}
            className="flex min-h-11 items-center gap-1 rounded-full px-2 text-[11px] text-fg-subtle transition hover:bg-tile hover:text-fg sm:min-h-8"
          >
            <Eye className="size-3.5" />
            {t('settingsEngine.restore')}
          </button>
        </div>
      ))}
    </SettingsRowList>
  )
}
