import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'
import { typedWallpaperKey } from '../model/wallpaper-display'
import { WALLPAPER_TABS, type WallpaperTab } from '../tabs'

interface WallpaperTabNavProps {
  tab: WallpaperTab
  isMobile: boolean
  favoriteCount: number
  customCount: number
  onChange: (tab: WallpaperTab) => void
}

export function WallpaperTabNav({
  tab,
  isMobile,
  favoriteCount,
  customCount,
  onChange,
}: WallpaperTabNavProps) {
  const { t } = useI18n()
  if (isMobile) {
    return (
      <div className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-[var(--line)] px-3 py-2">
        {WALLPAPER_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] transition',
              tab === item.id
                ? 'bg-accent font-medium text-accent-fg shadow-sm'
                : 'text-fg-muted',
            )}
          >
            {item.icon}
            {t(typedWallpaperKey(`wallpaper.tabs.${item.id}`))}
            {item.id === 'favorites' && favoriteCount > 0 ? (
              <span className="text-[9px] text-fg-subtle">{favoriteCount}</span>
            ) : null}
          </button>
        ))}
      </div>
    )
  }

  return (
    <nav className="space-y-0.5 border-r border-[var(--line)] p-3">
      {WALLPAPER_TABS.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          className={cn(
            'flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[12px] transition',
            tab === item.id
              ? 'bg-accent/15 font-medium text-accent'
              : 'text-fg-muted hover:bg-tile hover:text-fg',
          )}
        >
          {item.icon}
          <span className="flex-1">
            {t(typedWallpaperKey(`wallpaper.tabs.${item.id}`))}
          </span>
          {item.id === 'favorites' && favoriteCount > 0 ? (
            <span className="rounded-full bg-tile px-1.5 text-[9px] text-fg-subtle">
              {favoriteCount}
            </span>
          ) : null}
          {item.id === 'custom' && customCount > 0 ? (
            <span className="rounded-full bg-tile px-1.5 text-[9px] text-fg-subtle">
              {customCount}
            </span>
          ) : null}
        </button>
      ))}
      <div className="px-3 pt-3 text-[9px] leading-relaxed text-fg-subtle">
        {t(typedWallpaperKey('wallpaper.tabs.favoriteHint'))}
      </div>
    </nav>
  )
}
