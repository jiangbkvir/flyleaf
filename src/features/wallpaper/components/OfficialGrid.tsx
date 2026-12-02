import { useMemo } from 'react'
import { OFFICIAL_WALLPAPERS } from '@/config/wallpapers'
import type { WallpaperState } from '@/types'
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
            title={item.title}
            subtitle={item.tag}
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
        官方壁纸为扉页自制矢量素材，可自由用于个人首页。
      </p>
    </div>
  )
}
