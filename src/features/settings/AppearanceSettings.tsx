import { Image, LayoutGrid, Palette, SlidersHorizontal, Star } from 'lucide-react'
import { SettingsRow, SettingsSection } from '@/components/settings/SettingsSection'
import { SegmentedControl } from '@/components/SegmentedControl'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { ACCENT_PRESETS } from '@/config/themes'
import { useApp } from '@/store/app-store'
import type { SchemeMode, WallpaperFit } from '@/types'
import { cn } from '@/lib/utils'

function WallpaperPreview() {
  const { settings } = useApp()
  const { appearance } = settings
  const { wallpaper } = appearance
  const isColor = wallpaper.kind === 'color'
  const previewUrl = wallpaper.poster || wallpaper.url
  const color = wallpaper.color || appearance.accent

  return (
    <div className="relative aspect-[16/8] w-full overflow-hidden rounded-2xl border border-panel-border bg-[#101419]">
      {isColor ? (
        <>
          <div className="absolute inset-0" style={{ backgroundColor: color }} />
          {appearance.effect !== 'none' ? (
            <div
              className="absolute -inset-[12%]"
              style={{
                backgroundImage: `var(--effect-${appearance.effect}-preview)`,
                filter: `blur(${Math.max(appearance.blur, 8)}px)`,
                opacity: 0.88,
              }}
            />
          ) : null}
        </>
      ) : previewUrl ? (
        <img
          src={previewUrl}
          alt=""
          className="absolute inset-0 size-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-white/40">
          <Image className="size-8" />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 text-white">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/60">当前壁纸</p>
          <p className="mt-0.5 text-sm font-medium">{wallpaper.title || '自定义背景'}</p>
        </div>
        <span className="rounded-full border border-white/20 bg-black/25 px-2.5 py-1 text-[10px] backdrop-blur-md">
          {wallpaper.kind === 'dynamic'
            ? '动态'
            : wallpaper.kind === 'color'
              ? '纯色'
              : wallpaper.kind === 'bing'
                ? '必应'
                : wallpaper.kind.startsWith('custom')
                  ? '本机'
                  : '官方'}
        </span>
      </div>
    </div>
  )
}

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
      <SettingsSection title="壁纸" description="官方、必应、动态、纯色与本机媒体，全部即时生效。">
        <button
          type="button"
          onClick={onOpenWallpaper}
          onPointerEnter={onPrefetchWallpaper}
          onFocus={onPrefetchWallpaper}
          className="group relative block w-full text-left"
        >
          <WallpaperPreview />
          <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full border border-white/20 bg-black/30 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md transition group-hover:bg-black/45">
            <LayoutGrid className="size-3" />
            打开壁纸库
          </span>
        </button>
        <div className="flex items-center justify-between px-1 text-[11px] text-fg-subtle">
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
      </SettingsSection>

      <SettingsSection title="界面明暗" description="自动模式跟随电脑系统的浅色或深色设置。">
        <SegmentedControl<SchemeMode>
          value={appearance.scheme}
          onChange={(value) => updateAppearance({ scheme: value })}
          options={[
            { value: 'auto', label: '自动' },
            { value: 'light', label: '浅色' },
            { value: 'dark', label: '深色' },
          ]}
        />
      </SettingsSection>

      <SettingsSection
        title="主题色"
        description="系统强调色，影响按钮、选中态等界面细节，与壁纸颜色相互独立。"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {ACCENT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              title={preset.name}
              onClick={() => updateAppearance({ accent: preset.hex })}
              className={cn(
                'relative size-7 rounded-full border border-black/10 transition hover:scale-110',
                appearance.accent.toLowerCase() === preset.hex.toLowerCase() &&
                  'ring-2 ring-[var(--fg)] ring-offset-2 ring-offset-transparent',
              )}
              style={{ backgroundColor: preset.hex }}
            >
              <span className="sr-only">{preset.name}</span>
            </button>
          ))}
          <label
            className="relative flex size-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-[color-mix(in_srgb,var(--fg)_30%,transparent)] text-fg-muted transition hover:bg-tile"
            title="自定义颜色"
          >
            <Palette className="size-3.5" />
            <input
              type="color"
              value={appearance.accent}
              onChange={(event) => updateAppearance({ accent: event.target.value })}
              className="absolute inset-0 cursor-pointer opacity-0"
              aria-label="自定义主题色"
            />
          </label>
          <span className="ml-auto font-mono text-[10px] uppercase text-fg-subtle">
            {appearance.accent}
          </span>
        </div>
      </SettingsSection>

      <SettingsSection
        title="卡片透明度"
        description="只调整工具卡片与网址卡片的背景透明度，不影响搜索框、弹窗和设置面板。"
      >
        <div className="rounded-xl border border-[var(--line)] p-3">
          <div className="mb-1 flex items-center justify-between text-[11px] text-fg-muted">
            <span className="flex items-center gap-1">
              <LayoutGrid className="size-3" />
              卡片背景不透明度
            </span>
            <span className="tabular">{appearance.cardOpacity ?? 100}%</span>
          </div>
          <Slider
            value={[appearance.cardOpacity ?? 100]}
            min={0}
            max={100}
            step={1}
            onValueChange={([value]) => updateAppearance({ cardOpacity: value })}
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title="画面微调"
        description="纯色只使用模糊；图片与视频还可以使用遮罩和填充方式。"
      >
        <div className="space-y-4 rounded-xl border border-[var(--line)] p-3">
          {wallpaper.kind === 'color' ? null : (
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px] text-fg-muted">
              <span className="flex items-center gap-1">
                <SlidersHorizontal className="size-3" />
                遮罩浓度
              </span>
              <span className="tabular">{appearance.overlayOpacity}%</span>
            </div>
            <Slider
              value={[appearance.overlayOpacity]}
              min={0}
              max={80}
              step={1}
              onValueChange={([value]) => updateAppearance({ overlayOpacity: value })}
            />
          </div>
          )}
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px] text-fg-muted">
              <span>{wallpaper.kind === 'color' ? '纯色模糊' : '背景模糊'}</span>
              <span className="tabular">{appearance.blur}px</span>
            </div>
            <Slider
              value={[appearance.blur]}
              min={0}
              max={wallpaper.kind === 'color' ? 40 : 24}
              step={1}
              onValueChange={([value]) => updateAppearance({ blur: value })}
            />
          </div>
          {wallpaper.kind === 'color' ? null : (
          <div>
            <p className="mb-1.5 text-[11px] text-fg-muted">填充方式</p>
            <SegmentedControl<WallpaperFit>
              value={appearance.fit}
              onChange={(value) => updateAppearance({ fit: value })}
              options={[
                { value: 'cover', label: '铺满裁切' },
                { value: 'contain', label: '完整显示' },
              ]}
            />
          </div>
          )}
        </div>
      </SettingsSection>

      <SettingsSection title="首页布局">
        <SettingsRow label="首页展示网址导航栏" description="开启后搜索与网址同屏展示；关闭后首屏只保留搜索，向下滚动一屏进入网址。">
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
      </SettingsSection>
    </div>
  )
}
