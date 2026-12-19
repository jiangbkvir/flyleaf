import type { ReactNode } from 'react'
import { ChevronDown, Settings2 } from 'lucide-react'
import { MotionIconButton } from '@/components/motion/MotionIconControl'
import { useI18n } from '@/lib/i18n'

interface DashboardCardInlineSettingsProps {
  label: string
  onClose: () => void
  children: ReactNode
}

export function DashboardCardInlineSettings({
  label,
  onClose,
  children,
}: DashboardCardInlineSettingsProps) {
  const { t } = useI18n()

  return (
    <section
      role="region"
      aria-label={t('widgets.frame.inlineSettingsLabel', { label })}
      data-inline-settings-panel="true"
      className="animate-tab-panel-in flex min-h-0 flex-1 flex-col overflow-hidden border-t border-[var(--line)] bg-field"
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-[var(--line)] px-3.5 py-2">
        <Settings2 aria-hidden="true" className="size-3.5 text-accent" />
        <h4 className="min-w-0 flex-1 truncate text-[12px] font-semibold text-fg">
          {t('widgets.frame.inlineSettingsTitle', { label })}
        </h4>
        <span className="shrink-0 text-[10px] text-fg-subtle">{t('widgets.frame.instantSave')}</span>
        <MotionIconButton
          aria-label={t('widgets.frame.collapseSettings')}
          title={t('widgets.frame.collapseSettings')}
          onClick={onClose}
          effect="nudge"
          className="flex size-7 shrink-0 items-center justify-center rounded-lg text-fg-subtle transition-colors hover:bg-tile hover:text-fg"
          icon={<ChevronDown className="size-3.5" />}
        />
      </div>
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain p-3.5">
        {children}
      </div>
    </section>
  )
}
