import { useEffect, useState, type CSSProperties } from 'react'
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { hostnameOf, initialsOf, hashString, cn } from '@/lib/utils'
import type { LinkItem } from '@/types'

const AVATAR_COLORS = [
  ['#5db31f', '#2f6b12'],
  ['#f59e0b', '#b45309'],
  ['#3b82f6', '#1d4ed8'],
  ['#ec4899', '#be185d'],
  ['#8b5cf6', '#6d28d9'],
  ['#14b8a6', '#0f766e'],
  ['#ef4444', '#b91c1c'],
  ['#0ea5e9', '#0369a1'],
]

export function LinkIcon({ link, size = 'md' }: { link: LinkItem; size?: 'sm' | 'md' }) {
  const host = hostnameOf(link.url)
  const sources = link.icon
    ? [link.icon]
    : host
      ? [
          `https://icon.horse/icon/${host}`,
          `https://icons.duckduckgo.com/ip3/${host}.ico`,
        ]
      : []
  const [sourceIndex, setSourceIndex] = useState(0)
  const source = sources[sourceIndex]
  const palette = AVATAR_COLORS[hashString(link.title) % AVATAR_COLORS.length]

  useEffect(() => {
    setSourceIndex(0)
  }, [host, link.icon])

  if (!source) {
    return (
      <span
        className={cn(
          'flex shrink-0 items-center justify-center rounded-[10px] font-semibold text-white shadow-sm',
          size === 'sm' ? 'size-7 text-[10px]' : 'size-8 text-[11px]',
        )}
        style={{ backgroundImage: `linear-gradient(135deg, ${palette[0]}, ${palette[1]})` }}
      >
        {initialsOf(link.title)}
      </span>
    )
  }

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-white/75 shadow-sm',
        size === 'sm' ? 'size-7' : 'size-8',
      )}
    >
      <img
        src={source}
        alt=""
        className={size === 'sm' ? 'size-4' : 'size-5'}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => {
          if (sourceIndex < sources.length - 1) {
            setSourceIndex((current) => current + 1)
          } else {
            setSourceIndex(sources.length)
          }
        }}
      />
    </span>
  )
}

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
  const manage = showManage && !readOnly
  return (
    <div className={cn('link-card group relative', className)} style={style}>
      <a
        href={link.url}
        target="_blank"
        rel="noreferrer noopener"
        title={link.description || link.title}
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
          {link.title}
        </span>
      </a>
      {manage ? (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="absolute right-1 top-1/2 flex size-7 -translate-y-1/2 scale-90 items-center justify-center rounded-full text-fg-subtle opacity-0 transition-[opacity,transform,background-color,color] duration-200 hover:bg-black/10 hover:text-fg focus-visible:opacity-100 group-hover:scale-100 group-hover:opacity-100 data-[state=open]:scale-100 data-[state=open]:opacity-100"
            aria-label={`管理 ${link.title}`}
          >
            <MoreHorizontal className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onEdit(link)}>
            <Pencil className="size-3.5" />
            编辑
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onHide(link)}>
            <span className="size-3.5 rounded border border-current" />
            在首页隐藏
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => onDelete(link)}
            className="text-red-500 focus:text-red-500"
          >
            <Trash2 className="size-3.5" />
            删除
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      ) : null}
    </div>
  )
}
