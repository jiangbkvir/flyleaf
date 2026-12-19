import { DYNAMIC_WALLPAPERS } from '@/config/wallpapers'
import type { WallpaperState } from '@/types'
import { useI18n } from '@/lib/i18n'
import {
  typedWallpaperKey,
  wallpaperItemSubtitle,
  wallpaperItemTitle,
} from '../model/wallpaper-display'
import { WallpaperTile } from './WallpaperTile'
import type { WallpaperGridCommon } from './grid-types'

export function DynamicGrid({
  effect,
  blur,
  isActive,
  isFavorite,
  onApplyItem,
  onToggleFavorite,
}: WallpaperGridCommon) {
  const { t } = useI18n()
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-medium text-fg">
          {t(typedWallpaperKey('wallpaper.dynamic.all'))}
        </span>
        <span className="text-[10px] text-fg-subtle">
          {t(typedWallpaperKey('wallpaper.dynamic.count'), {
            count: DYNAMIC_WALLPAPERS.length,
          })}
        </span>
        <span className="h-px flex-1 bg-[var(--line)]" />
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {DYNAMIC_WALLPAPERS.map((item) => {
          const state: WallpaperState = {
            kind: 'dynamic',
            id: item.id,
            url: item.url,
            poster: item.poster,
            title: item.title,
          }
          return (
            <WallpaperTile
              key={item.key}
              title={wallpaperItemTitle(t, item)}
              subtitle={wallpaperItemSubtitle(t, item)}
              image={item.poster}
              video
              effect={effect}
              blur={blur}
              active={isActive(state)}
              favorite={isFavorite(state)}
              onApply={() => onApplyItem(item)}
              onFavorite={() => onToggleFavorite(state)}
            />
          )
        })}
      </div>
      <p className="text-[10px] leading-relaxed text-fg-subtle">
        {t(typedWallpaperKey('wallpaper.dynamic.description'))}
      </p>
    </div>
  )
}
