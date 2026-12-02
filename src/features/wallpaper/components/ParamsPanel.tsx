import { Slider } from '@/components/ui/slider'
import { SegmentedControl } from '@/components/SegmentedControl'
import type {
  AppearanceSettings,
  WallpaperFit,
  WallpaperState,
} from '@/types'

export function ParamsPanel({
  appearance,
  wallpaper,
  onUpdate,
}: {
  appearance: AppearanceSettings
  wallpaper: WallpaperState
  onUpdate: (patch: Partial<AppearanceSettings>) => void
}) {
  return (
    <div className="max-w-lg space-y-5">
      {wallpaper.kind === 'color' ? null : (
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px] text-fg-muted">
            <span>遮罩浓度</span>
            <span className="tabular">{appearance.overlayOpacity}%</span>
          </div>
          <Slider
            value={[appearance.overlayOpacity]}
            min={0}
            max={80}
            step={1}
            onValueChange={([value]) => onUpdate({ overlayOpacity: value })}
          />
        </div>
      )}
      <div>
        <div className="mb-1 flex items-center justify-between text-[11px] text-fg-muted">
          <span>背景模糊</span>
          <span className="tabular">{appearance.blur}px</span>
        </div>
        <Slider
          value={[appearance.blur]}
          min={0}
          max={24}
          step={1}
          onValueChange={([value]) => onUpdate({ blur: value })}
        />
      </div>
      {wallpaper.kind === 'color' ? null : (
        <div>
          <p className="mb-1.5 text-[11px] text-fg-muted">填充方式</p>
          <SegmentedControl<WallpaperFit>
            value={appearance.fit}
            onChange={(value) => onUpdate({ fit: value })}
            options={[
              { value: 'cover', label: '铺满裁切' },
              { value: 'contain', label: '完整显示' },
            ]}
          />
        </div>
      )}
    </div>
  )
}
