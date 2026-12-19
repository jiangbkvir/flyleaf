import { Plus } from 'lucide-react'
import { WIDGET_GROUPS } from '@/widgets/registry'
import type { WidgetDefinition } from '@/widgets/types'
import { MotionIconButton } from '@/components/motion/MotionIconControl'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useI18n } from '@/lib/i18n'
import { widgetCategoryLabel, widgetTitle } from '@/widgets/i18n/meta'

export function WidgetMenuItems({
  onAdd,
}: {
  onAdd: (id: string) => void
}) {
  const i18n = useI18n()
  return (
    <>
      {WIDGET_GROUPS.map((group, index) => (
        <div key={group.category}>
          {index > 0 ? <DropdownMenuSeparator /> : null}
          <div className="px-2 py-1.5 text-[10px] font-medium tracking-[0.12em] text-fg-subtle">
            {widgetCategoryLabel(i18n, group.category)}
          </div>
          {group.widgets.map((definition: WidgetDefinition) => {
            const Icon = definition.icon
            return (
              <DropdownMenuItem
                key={definition.id}
                onSelect={() => onAdd(definition.id)}
              >
                <span className="text-accent">
                  <Icon className="size-4" strokeWidth={1.9} />
                </span>
                {widgetTitle(i18n, definition.id)}
              </DropdownMenuItem>
            )
          })}
        </div>
      ))}
    </>
  )
}

export function AddCardButton({
  onAdd,
}: {
  onAdd: (id: string) => void
}) {
  const { t } = useI18n()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <MotionIconButton
          aria-label={t('tools.addCard')}
          title={t('tools.addCard')}
          effect="spin"
          className="glass-tile flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-fg-muted transition-colors hover:text-fg sm:px-3.5"
          icon={<Plus className="size-4" />}
        >
          <span className="hidden sm:inline">{t('tools.addCard')}</span>
        </MotionIconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-80 w-56 overflow-y-auto">
        <WidgetMenuItems onAdd={onAdd} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
