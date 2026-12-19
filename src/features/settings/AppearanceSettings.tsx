import { LayoutGrid, Palette, Star } from 'lucide-react'
import {
  SettingsCard,
  SettingsField,
  SettingsRow,
  SettingsRowList,
  SettingsSection,
} from '@/components/settings/SettingsSection'
import { SegmentedControl } from '@/components/SegmentedControl'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { ACCENT_PRESETS } from '@/config/themes'
import { useApp } from '@/store/app-store'
import type { SchemeMode, WallpaperFit } from '@/types'
import { cn } from '@/lib/utils'
import { WallpaperPreview } from './appearance/WallpaperPreview'

export function AppearanceSettings({
  onOpenWallpaper,
  onPrefetchWallpaper,
}: {
  onOpenWallpaper: () => void
  onPrefetchWallpaper?: () => void
}) {
  const { settings, updateAppearance, updateLayout } = useApp()
  const { appearance, layout } = settings
  const { wallpaper } = appearance

  return (
    <div className="space-y-7">
      <SettingsSection
        title="壁纸"
        description="官方、必应、动态、纯色与本机媒体，全部即时生效。"
      >
        <SettingsCard padded>
          <button
            type="button"
            onClick={onOpenWallpaper}
            onPointerEnter={onPrefetchWallpaper}
            onFocus={onPrefetchWallpaper}
            className="group relative block w-full overflow-hidden rounded-xl text-left"
          >
            <WallpaperPreview />
            <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full border border-white/20 bg-black/30 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md transition group-hover:bg-black/45">
              <LayoutGrid className="size-3" />
              打开壁纸库
            </span>
          </button>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-0.5 text-[11px] text-fg-subtle">
            <span className="flex items-center gap-1">
              <Star className="size-3" />
              我的收藏 {appearance.favorites.length} 张
            </span>
            <span>
              {wallpaper.kind === 'color'
                ? `纯色模糊 ${appearance.blur}px`
                : `遮罩 ${appearance.overlayOpacity}% · 模糊 ${appearance.blur}px`}
            </span>
          </div>
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title="主题与明暗" description="统一调整系统明暗、强调色与卡片背景。">
        <SettingsCard>
          <SettingsRowList>
            <SettingsRow
              label="界面明暗"
              description="自动模式跟随电脑系统的浅色或深色设置。"
            >
              <SegmentedControl<SchemeMode>
                value={appearance.scheme}
                onChange={(value) => updateAppearance({ scheme: value })}
                options={[
                  { value: 'auto', label: '自动' },
                  { value: 'light', label: '浅色' },
                  { value: 'dark', label: '深色' },
                ]}
                className="w-40"
              />
            </SettingsRow>

            <SettingsField
              label="主题色"
              description="系统强调色，影响按钮、选中态等界面细节，与壁纸颜色相互独立。"
            >
              <div className="flex flex-wrap items-center gap-1">
                {ACCENT_PRESETS.map((preset) => {
                  const selected =
                    appearance.accent.toLowerCase() === preset.hex.toLowerCase()
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.name}
                      onClick={() => updateAppearance({ accent: preset.hex })}
                      className="group flex size-11 items-center justify-center rounded-full sm:size-9"
                    >
                      <span
                        className={cn(
                          'size-7 rounded-full border border-black/10 transition group-hover:scale-110',
                          selected && 'ring-2 ring-[var(--fg)] ring-offset-2 ring-offset-transparent',
                        )}
                        style={{ backgroundColor: preset.hex }}
                      />
                      <span className="sr-only">{preset.name}</span>
                    </button>
                  )
                })}
                <label
                  className="group relative flex size-11 cursor-pointer items-center justify-center rounded-full sm:size-9"
                  title="自定义颜色"
                >
                  <span className="flex size-7 items-center justify-center rounded-full border border-dashed border-[color-mix(in_srgb,var(--fg)_30%,transparent)] text-fg-muted transition group-hover:bg-tile">
                    <Palette className="size-3.5" />
                  </span>
                  <input
                    type="color"
                    value={appearance.accent}
                    onChange={(event) => updateAppearance({ accent: event.target.value })}
                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                    aria-label="自定义主题色"
                  />
                </label>
                <span className="ml-auto font-mono text-[10px] uppercase text-fg-subtle">
                  {appearance.accent}
                </span>
              </div>
            </SettingsField>

            <SettingsField
              label="卡片背景不透明度"
              description="只调整工具卡片与网址卡片的背景透明度，不影响搜索框、弹窗和设置面板。"
            >
              <div className="flex items-center justify-end text-[11px] tabular text-fg-muted">
                {appearance.cardOpacity ?? 100}%
              </div>
              <Slider
                className="min-h-11"
                value={[appearance.cardOpacity ?? 100]}
                min={0}
                max={100}
                step={1}
                aria-label="卡片背景不透明度"
                onValueChange={([value]) => updateAppearance({ cardOpacity: value })}
              />
            </SettingsField>
          </SettingsRowList>
        </SettingsCard>
      </SettingsSection>

      <SettingsSection
        title="画面微调"
        description="纯色只使用模糊；图片与视频还可以使用遮罩和填充方式。"
      >
        <SettingsCard>
          <SettingsRowList>
            {wallpaper.kind === 'color' ? null : (
              <SettingsField label="遮罩浓度">
                <div className="flex items-center justify-end text-[11px] tabular text-fg-muted">
                  {appearance.overlayOpacity}%
                </div>
                <Slider
                  className="min-h-11"
                  value={[appearance.overlayOpacity]}
                  min={0}
                  max={80}
                  step={1}
                  aria-label="遮罩浓度"
                  onValueChange={([value]) => updateAppearance({ overlayOpacity: value })}
                />
              </SettingsField>
            )}

            <SettingsField label={wallpaper.kind === 'color' ? '纯色模糊' : '背景模糊'}>
              <div className="flex items-center justify-end text-[11px] tabular text-fg-muted">
                {appearance.blur}px
              </div>
              <Slider
                className="min-h-11"
                value={[appearance.blur]}
                min={0}
                max={wallpaper.kind === 'color' ? 40 : 24}
                step={1}
                aria-label={wallpaper.kind === 'color' ? '纯色模糊' : '背景模糊'}
                onValueChange={([value]) => updateAppearance({ blur: value })}
              />
            </SettingsField>

            {wallpaper.kind === 'color' ? null : (
              <SettingsField label="填充方式">
                <SegmentedControl<WallpaperFit>
                  value={appearance.fit}
                  onChange={(value) => updateAppearance({ fit: value })}
                  options={[
                    { value: 'cover', label: '铺满裁切' },
                    { value: 'contain', label: '完整显示' },
                  ]}
                />
              </SettingsField>
            )}
          </SettingsRowList>
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title="首页布局">
        <SettingsCard>
          <SettingsRowList>
            <SettingsRow
              label="首页展示网址导航栏"
              description="开启后搜索与网址同屏展示；关闭后首屏只保留搜索，向下滚动一屏进入网址。"
            >
              <Switch
                checked={layout.showNavOnHome}
                onCheckedChange={(checked) => updateLayout({ showNavOnHome: checked })}
              />
            </SettingsRow>
            <SettingsRow
              label="展示「常用」分类"
              description="在分类最前方显示按点击次数排序的常用网址，最多 12 个。"
            >
              <Switch
                checked={layout.showFrequent !== false}
                onCheckedChange={(checked) => updateLayout({ showFrequent: checked })}
              />
            </SettingsRow>
            <SettingsRow
              label="显示左上角品牌"
              description="关闭后隐藏左上角的扉页 Logo 与介绍文案。"
            >
              <Switch
                checked={layout.showBrand !== false}
                onCheckedChange={(checked) => updateLayout({ showBrand: checked })}
              />
            </SettingsRow>
          </SettingsRowList>
        </SettingsCard>
      </SettingsSection>
    </div>
  )
}
