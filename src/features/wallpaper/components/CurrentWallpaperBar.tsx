import { Heart } from 'lucide-react'
import type { WallpaperState } from '@/types'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import {
  typedWallpaperKey,
  wallpaperKindLabel,
  wallpaperTitle,
} from '../model/wallpaper-display'

export function CurrentWallpaperBar({
  wallpaper,
  accent,
  favorite,
  onToggleFavorite,
}: {
  wallpaper: WallpaperState
  accent: string
  favorite: boolean
  onToggleFavorite: () => void
}) {
  const { t } = useI18n()
  const thumb =
    wallpaper.kind === 'color'
      ? null
      : wallpaper.poster || (wallpaper.kind === 'custom-video' ? null : wallpaper.url)

  return (
    <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-[var(--line)] bg-tile px-2 py-1.5">
      <div className="relative h-9 w-14 shrink-0 overflow-hidden rounded-lg bg-black/20">
        {thumb ? (
          <img
            src={thumb}
            alt=""
            className="size-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="size-full" style={{ backgroundColor: wallpaper.color || accent }} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-medium text-fg">
          {wallpaperTitle(t, wallpaper)}
        </p>
        <p className="text-[9px] uppercase tracking-wide text-fg-subtle">
          {wallpaperKindLabel(t, wallpaper.kind)}
        </p>
      </div>
      <button
        type="button"
        onClick={onToggleFavorite}
        className="flex size-8 items-center justify-center rounded-full text-fg-subtle transition hover:bg-tile hover:text-fg"
        aria-label={t(typedWallpaperKey('wallpaper.current.favorite'))}
      >
        <Heart className={cn('size-4', favorite && 'fill-current text-rose-400')} />
      </button>
    </div>
  )
}
