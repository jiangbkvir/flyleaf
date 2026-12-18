import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Switch } from '@/components/ui/switch'
import { SettingsRow } from '@/components/settings/SettingsSection'
import type { BookmarkCategory } from '@/types'

interface CategoryHeaderProps {
  category: BookmarkCategory
  onToggle: () => void
  onRename: () => void
  onDelete: () => void
}

export function CategoryHeader({
  category,
  onToggle,
  onRename,
  onDelete,
}: CategoryHeaderProps) {
  return (
    <SettingsRow
      label={<span className="block truncate">{category.name}</span>}
      description={`${category.groups.reduce(
        (sum, group) => sum + group.links.length,
        0,
      )} 个网址`}
    >
      <div className="flex items-center gap-1">
        <Switch
          checked={category.visible}
          onCheckedChange={onToggle}
          aria-label="显示分类"
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex size-11 items-center justify-center rounded-full text-fg-subtle transition hover:bg-tile hover:text-fg sm:size-8"
              aria-label="分类操作"
            >
              <MoreHorizontal className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onRename}>
              <Pencil className="size-3.5" />
              重命名
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-red-500 focus:text-red-500"
              onSelect={onDelete}
            >
              <Trash2 className="size-3.5" />
              删除分类
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </SettingsRow>
  )
}
