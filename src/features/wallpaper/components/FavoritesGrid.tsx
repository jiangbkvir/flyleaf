import { Heart } from 'lucide-react'
import type {
  AppearanceSettings,
  FavoriteWallpaper,
  WallpaperState,
} from '@/types'
import { useI18n } from '@/lib/i18n'
import {
  typedWallpaperKey,
  wallpaperKindLabel,
  wallpaperTitle,
} from '../model/wallpaper-display'
import { WallpaperTile } from './WallpaperTile'

export function FavoritesGrid({
  appearance,
  favorites,
  isActive,
  onApply,
  onToggleFavorite,
}: {
  appearance: AppearanceSettings
  favorites: FavoriteWallpaper[]
  isActive: (state: WallpaperState) => boolean
  onApply: (favorite: FavoriteWallpaper) => void
  onToggleFavorite: (favorite: FavoriteWallpaper) => void
}) {
  const { t } = useI18n()
  if (favorites.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line)] py-16 text-center">
        <Heart className="size-6 text-fg-subtle" />
        <p className="mt-2 text-xs text-fg-muted">
          {t(typedWallpaperKey('wallpaper.favorites.emptyTitle'))}
        </p>
        <p className="mt-0.5 text-[10px] text-fg-subtle">
          {t(typedWallpaperKey('wallpaper.favorites.emptyDescription'))}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {favorites.map((favorite) => (
          <WallpaperTile
            key={`${favorite.kind}:${favorite.id}`}
            title={wallpaperTitle(t, favorite)}
            subtitle={wallpaperKindLabel(t, favorite.kind)}
            image={favorite.poster || favorite.url}
            color={favorite.kind === 'color' ? favorite.color : undefined}
            video={favorite.kind === 'dynamic' || favorite.kind === 'custom-video'}
            effect={appearance.effect}
            blur={appearance.blur}
            active={isActive(favorite)}
            favorite
            onApply={() => onApply(favorite)}
            onFavorite={() => onToggleFavorite(favorite)}
          />
        ))}
      </div>
    </div>
  )
}
