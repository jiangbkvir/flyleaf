import { DYNAMIC_WALLPAPERS } from '@/config/wallpapers'
import type { WallpaperState } from '@/types'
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
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-medium text-fg">全部动态壁纸</span>
        <span className="text-[10px] text-fg-subtle">
          {DYNAMIC_WALLPAPERS.length} 段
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
              title={item.title}
              subtitle={item.subtitle}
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
        动态壁纸为站点内置素材，文件约 0.3–15MB，静音循环播放；加载失败会自动降级为封面。
      </p>
    </div>
  )
}
