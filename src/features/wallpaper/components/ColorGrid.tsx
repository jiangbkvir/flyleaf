import type { AppearanceSettings, BackgroundEffect, WallpaperState } from '@/types'
import { BACKGROUND_EFFECTS, effectStyle } from '@/config/themes'
import { cn } from '@/lib/utils'

const COLORS: Array<[string, string]> = [
  ['#5DB31F', '青柠'],
  ['#FF5B1F', '活力橙'],
  ['#E89B0C', '琥珀'],
  ['#EC4466', '樱桃'],
  ['#8B5CF6', '葡萄'],
  ['#2F7BF6', '海蓝'],
  ['#0FA595', '青碧'],
  ['#F2EFE8', '雾白'],
  ['#2B2E33', '石墨'],
  ['#DCE7EA', '海盐'],
]

export function ColorGrid({
  appearance,
  wallpaper,
  onApplyColor,
  onEffectChange,
}: {
  appearance: AppearanceSettings
  wallpaper: WallpaperState
  onApplyColor: (color: string, name: string) => void
  onEffectChange: (effect: BackgroundEffect) => void
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {COLORS.map(([color, name]) => {
          const active =
            wallpaper.kind === 'color' &&
            wallpaper.color?.toLowerCase() === color.toLowerCase()
          return (
            <button
              key={color}
              type="button"
              onClick={() => onApplyColor(color, name)}
              className={cn(
                'group overflow-hidden rounded-2xl border p-1 transition',
                active
                  ? 'border-accent ring-2 ring-[color-mix(in_srgb,var(--accent)_30%,transparent)]'
                  : 'border-black/5 hover:border-black/20',
              )}
            >
              <span
                className="relative block aspect-square w-full overflow-hidden rounded-xl"
                style={{ backgroundColor: color }}
              />
              <span className="mt-1 flex items-center justify-between px-1 pb-1">
                <span className="text-[10px] font-medium text-fg">{name}</span>
                <span className="font-mono text-[8px] uppercase text-fg-subtle">
                  {color}
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <div>
        <p className="mb-2 text-[11px] font-medium text-fg">纯色壁纸的模糊光晕</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {BACKGROUND_EFFECTS.map((effect) => (
            <button
              key={effect.id}
              type="button"
              onClick={() => onEffectChange(effect.id as BackgroundEffect)}
              className={cn(
                'rounded-xl border p-1 text-left transition',
                appearance.effect === effect.id
                  ? 'border-accent/60 bg-tile'
                  : 'border-transparent hover:bg-tile',
              )}
            >
              <span
                className="block h-9 w-full rounded-lg border border-black/5"
                style={{
                  backgroundColor: wallpaper.color || appearance.accent,
                  backgroundImage:
                    effect.id === 'none'
                      ? undefined
                      : effectStyle(
                          effect.id as BackgroundEffect,
                          wallpaper.color || appearance.accent,
                        ).backgroundImage,
                  filter:
                    effect.id === 'none'
                      ? undefined
                      : `blur(${Math.max(appearance.blur, 6) / 5}px)`,
                }}
              />
              <span className="mt-1 block px-0.5 pb-0.5 text-[10px] text-fg">
                {effect.name}
              </span>
            </button>
          ))}
        </div>
      </div>
      <p className="text-[10px] text-fg-subtle">
        这里只调整当前纯色壁纸的呈现效果。
      </p>
    </div>
  )
}
