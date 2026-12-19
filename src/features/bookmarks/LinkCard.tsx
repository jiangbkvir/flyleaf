import type { CSSProperties } from 'react'
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { LinkIcon } from '@/components/LinkIcon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import type { LinkItem } from '@/types'
import { useI18n } from '@/lib/i18n'
import { siteLinkTitle } from '@/lib/model/bookmarks/site-display'

export function LinkCard({
  link,
  onEdit,
  onDelete,
  onHide,
  onVisit,
  dense = false,
  readOnly = false,
  showManage = true,
  className,
  style,
}: {
  link: LinkItem
  onEdit: (link: LinkItem) => void
  onDelete: (link: LinkItem) => void
  onHide: (link: LinkItem) => void
  onVisit?: (link: LinkItem) => void
  dense?: boolean
  readOnly?: boolean
  showManage?: boolean
  className?: string
  style?: CSSProperties
}) {
  const { t } = useI18n()
  const manage = showManage && !readOnly
  const title = siteLinkTitle(t, link)
  return (
    <div className={cn('link-card group relative', className)} style={style}>
      <a
        href={link.url}
        target="_blank"
        rel="noreferrer noopener"
        title={link.description || title}
        onClick={() => onVisit?.(link)}
        className={cn(
          'glass-tile-interactive relative flex items-center gap-2.5 overflow-hidden rounded-[15px] px-3 md:px-3.5',
          manage ? 'pr-7' : 'pr-3',
          dense ? 'h-11 md:h-12 [@media(min-height:900px)]:h-[52px]' : 'h-[52px] md:h-[58px]',
        )}
      >
        <span className="transition-transform duration-300 ease-out group-hover:-rotate-2 group-hover:scale-110">
          <LinkIcon link={link} />
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-fg transition-transform duration-300 ease-out group-hover:translate-x-0.5 md:text-sm">
          {title}
        </span>
      </a>
      {manage ? (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="absolute right-1 top-1/2 flex size-7 -translate-y-1/2 scale-90 items-center justify-center rounded-full text-fg-subtle opacity-0 transition-[opacity,transform,background-color,color] duration-200 hover:bg-black/10 hover:text-fg focus-visible:opacity-100 group-hover:scale-100 group-hover:opacity-100 data-[state=open]:scale-100 data-[state=open]:opacity-100"
            aria-label={t('bookmarks.manage', { title })}
          >
            <MoreHorizontal className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onEdit(link)}>
            <Pencil className="size-3.5" />
            {t('bookmarks.edit')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onHide(link)}>
            <span className="size-3.5 rounded border border-current" />
            {t('bookmarks.hide')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => onDelete(link)}
            className="text-red-500 focus:text-red-500"
          >
            <Trash2 className="size-3.5" />
            {t('bookmarks.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      ) : null}
    </div>
  )
}
