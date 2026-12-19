import type { ReactNode } from 'react'
import {
  CopyPlus,
  MoreHorizontal,
  Pencil,
  Settings2,
  SplitSquareHorizontal,
  Trash2,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MotionIconButton } from '@/components/motion/MotionIconControl'
import { useI18n } from '@/lib/i18n'

export interface DashboardCardMenuProps {
  editable: boolean
  menuExtra?: ReactNode
  onDelete?: () => void
  onDuplicate?: () => void
  onRename?: () => void
  onSettings?: () => void
  onUngroup?: () => void
  onOpenSettings: () => void
}

export function DashboardCardMenu({
  editable,
  menuExtra,
  onDelete,
  onDuplicate,
  onRename,
  onSettings,
  onUngroup,
  onOpenSettings,
}: DashboardCardMenuProps) {
  const { t } = useI18n()
  const hasMenu =
    editable && (onDelete || onDuplicate || onRename || onSettings || onUngroup || menuExtra)

  if (!hasMenu) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <MotionIconButton
          aria-label={t('widgets.frame.cardMenu')}
          effect="pop"
          className="flex size-7 shrink-0 items-center justify-center rounded-lg text-fg-subtle transition-colors hover:bg-tile hover:text-fg"
          icon={<MoreHorizontal className="size-4" />}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {menuExtra}
        {menuExtra && (onRename || onSettings || onUngroup || onDuplicate || onDelete) ? (
          <DropdownMenuSeparator />
        ) : null}
        {onSettings ? (
          <DropdownMenuItem onSelect={onOpenSettings}>
            <Settings2 className="size-3.5" />
            {t('widgets.frame.widgetSettings')}
          </DropdownMenuItem>
        ) : null}
        {onRename ? (
          <DropdownMenuItem onSelect={onRename}>
            <Pencil className="size-3.5" />
            {t('widgets.frame.renameCard')}
          </DropdownMenuItem>
        ) : null}
        {onUngroup ? (
          <DropdownMenuItem onSelect={onUngroup}>
            <SplitSquareHorizontal className="size-3.5" />
            {t('widgets.frame.ungroup')}
          </DropdownMenuItem>
        ) : null}
        {onDuplicate ? (
          <DropdownMenuItem onSelect={onDuplicate}>
            <CopyPlus className="size-3.5" />
            {t('widgets.frame.duplicate')}
          </DropdownMenuItem>
        ) : null}
        {onDelete ? (
          <DropdownMenuItem onSelect={onDelete} className="text-red-500 focus:text-red-500">
            <Trash2 className="size-3.5" />
            {t('widgets.frame.deleteCard')}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
