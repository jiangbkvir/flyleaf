import { useMemo } from 'react'
import { OFFICIAL_WALLPAPERS } from '@/config/wallpapers'
import type { WallpaperState } from '@/types'
import { useI18n } from '@/lib/i18n'
import {
  typedWallpaperKey,
  wallpaperItemSubtitle,
  wallpaperItemTitle,
} from '../model/wallpaper-display'
import { WallpaperTile } from './WallpaperTile'
import type { WallpaperGridCommon } from './grid-types'

export function OfficialGrid({
  effect,
  blur,
  isActive,
  isFavorite,
  onApplyItem,
  onToggleFavorite,
}: WallpaperGridCommon) {
  const { t } = useI18n()
  const officialTiles = useMemo(
    () =>
      OFFICIAL_WALLPAPERS.map((item) => {
        const state: WallpaperState = {
          kind: 'official',
          id: item.id,
          url: item.url,
          poster: item.poster,
          title: item.title,
        }
        return { item, state }
      }),
    [],
  )

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {officialTiles.map(({ item, state }) => (
          <WallpaperTile
            key={item.key}
            title={wallpaperItemTitle(t, item)}
            subtitle={wallpaperItemSubtitle(t, item)}
            image={item.url}
            effect={effect}
            blur={blur}
            active={isActive(state)}
            favorite={isFavorite(state)}
            onApply={() => onApplyItem(item)}
            onFavorite={() => onToggleFavorite(state)}
          />
        ))}
      </div>
      <p className="text-[10px] text-fg-subtle">
        {t(typedWallpaperKey('wallpaper.official.description'))}
      </p>
    </div>
  )
}
