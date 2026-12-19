import { CloudSun, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n'
import type { WallpaperState } from '@/types'
import { useBingWallpapers } from '../hooks/use-bing-wallpapers'
import { typedWallpaperKey } from '../model/wallpaper-display'
import { WallpaperTile } from './WallpaperTile'

export function BingGrid({
  onApply,
  onFavorite,
  isFavorite,
  activeId,
}: {
  onApply: (state: WallpaperState) => void
  onFavorite: (state: WallpaperState) => void
  isFavorite: (state: WallpaperState) => boolean
  activeId: string
}) {
  const { t } = useI18n()
  const { items, status, source, refresh } = useBingWallpapers(true)

  if (status === 'loading') {
    return (
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="aspect-[16/10] animate-pulse rounded-xl border border-black/5 bg-tile"
          />
        ))}
      </div>
    )
  }

  if (status === 'error' || items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line)] py-16 text-center">
        <CloudSun className="size-7 text-fg-subtle" />
        <p className="mt-2 text-xs text-fg-muted">
          {t(typedWallpaperKey('wallpaper.bing.unavailableTitle'))}
        </p>
        <p className="mt-0.5 text-[10px] text-fg-subtle">
          {t(typedWallpaperKey('wallpaper.bing.unavailableDescription'))}
        </p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={refresh}>
          <RefreshCw className="size-3.5" />
          {t(typedWallpaperKey('common.retry'))}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[10px] text-fg-subtle">
        <span>
          {source === 'remote'
            ? t(typedWallpaperKey('wallpaper.bing.sourceRemote'))
            : source === 'cache'
              ? t(typedWallpaperKey('wallpaper.bing.sourceCache'))
              : t(typedWallpaperKey('wallpaper.bing.sourceSnapshot'))}
        </span>
        <button
          type="button"
          onClick={refresh}
          className="flex items-center gap-1 rounded-full px-2 py-1 transition hover:bg-tile hover:text-fg"
        >
          <RefreshCw className="size-3" />
          {t(typedWallpaperKey('common.refresh'))}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => {
          const state: WallpaperState = {
            kind: 'bing',
            id: item.id,
            url: item.url,
            poster: item.url,
            title: item.title,
          }
          return (
            <WallpaperTile
              key={item.id}
              title={item.title}
              subtitle={item.date}
              image={item.url}
              effect="soft"
              blur={0}
              active={activeId === item.id}
              favorite={isFavorite(state)}
              onApply={() => onApply(state)}
              onFavorite={() => onFavorite(state)}
            />
          )
        })}
      </div>
      <p className="text-[10px] leading-relaxed text-fg-subtle">
        {t(typedWallpaperKey('wallpaper.bing.description'))}
      </p>
    </div>
  )
}
