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

export function WidgetMenuItems({
  onAdd,
}: {
  onAdd: (id: string) => void
}) {
  return (
    <>
      {WIDGET_GROUPS.map((group, index) => (
        <div key={group.category}>
          {index > 0 ? <DropdownMenuSeparator /> : null}
          <div className="px-2 py-1.5 text-[10px] font-medium tracking-[0.12em] text-fg-subtle">
            {group.category}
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
                {definition.title}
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
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <MotionIconButton
          aria-label="新增卡片"
          title="新增卡片"
          effect="spin"
          className="glass-tile flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-fg-muted transition-colors hover:text-fg sm:px-3.5"
          icon={<Plus className="size-4" />}
        >
          <span className="hidden sm:inline">新增卡片</span>
        </MotionIconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-80 w-56 overflow-y-auto">
        <WidgetMenuItems onAdd={onAdd} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
