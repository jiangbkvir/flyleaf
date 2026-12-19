import { useState } from 'react'
import { LayoutGrid, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useI18n } from '@/lib/i18n'
import { WidgetMenuItems } from './AddWidgetMenu'

export function ToolEmptyState({ onAdd }: { onAdd: (id: string) => void }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  return (
    <div className="glass-panel glass-card animate-tab-panel-in flex min-h-[340px] flex-col items-center justify-center rounded-[20px] px-6 py-16 text-center">
      <span
        className="animate-stagger-item flex size-12 items-center justify-center rounded-2xl bg-accent/10 text-accent"
        style={{ animationDelay: '60ms' }}
      >
        <LayoutGrid className="size-6" />
      </span>
      <h2
        className="animate-stagger-item mt-4 text-base font-semibold text-fg"
        style={{ animationDelay: '120ms' }}
      >
        {t('tools.emptyTitle')}
      </h2>
      <p
        className="animate-stagger-item mt-1.5 max-w-sm text-xs leading-relaxed text-fg-subtle"
        style={{ animationDelay: '170ms' }}
      >
        {t('tools.emptyDescription')}
      </p>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            size="sm"
            className="group animate-stagger-item mt-5"
            style={{ animationDelay: '220ms' }}
          >
            <Plus className="size-4 transition-transform duration-300 group-hover:rotate-90" />
            {t('tools.emptyAction')}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" className="max-h-80 w-56 overflow-y-auto">
          <WidgetMenuItems onAdd={onAdd} />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
