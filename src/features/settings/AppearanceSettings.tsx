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
import { useI18n } from '@/lib/i18n'
import { accentPresetLabel } from '@/lib/model/appearance/theme-display'
import { FaviconSettingsSection } from './appearance/FaviconSettingsSection'

export function AppearanceSettings({
  onOpenWallpaper,
  onPrefetchWallpaper,
}: {
  onOpenWallpaper: () => void
  onPrefetchWallpaper?: () => void
}) {
  const { settings, updateAppearance, updateLayout } = useApp()
  const { t } = useI18n()
  const { appearance, layout } = settings
  const { wallpaper } = appearance

  return (
    <div className="space-y-7">
      <SettingsSection
        title={t('settingsPanels.wallpaper')}
        description={t('settingsPanels.wallpaperDescription')}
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
              {t('settingsPanels.openWallpaper')}
            </span>
          </button>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-0.5 text-[11px] text-fg-subtle">
            <span className="flex items-center gap-1">
              <Star className="size-3" />
              {t('settingsPanels.favoritesCount', { count: appearance.favorites.length })}
            </span>
                <span>
                  {wallpaper.kind === 'color'
                    ? t('settingsPanels.colorBlur', { value: appearance.blur })
                    : t('settingsPanels.overlayBlur', { overlay: appearance.overlayOpacity, blur: appearance.blur })}
                </span>
          </div>
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title={t('settingsPanels.theme')} description={t('settingsPanels.themeDescription')}>
        <SettingsCard>
          <SettingsRowList>
            <SettingsRow
              label={t('settingsPanels.scheme')}
              description={t('settingsPanels.schemeDescription')}
            >
              <SegmentedControl<SchemeMode>
                value={appearance.scheme}
                onChange={(value) => updateAppearance({ scheme: value })}
                options={[
                  { value: 'auto', label: t('settingsPanels.auto') },
                  { value: 'light', label: t('settingsPanels.light') },
                  { value: 'dark', label: t('settingsPanels.dark') },
                ]}
                className="w-40"
              />
            </SettingsRow>

            <SettingsField
              label={t('settingsPanels.accent')}
              description={t('settingsPanels.accentDescription')}
            >
              <div className="flex flex-wrap items-center gap-1">
                {ACCENT_PRESETS.map((preset) => {
                  const selected =
                    appearance.accent.toLowerCase() === preset.hex.toLowerCase()
                  const label = accentPresetLabel(t, preset)
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      title={label}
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
                      <span className="sr-only">{label}</span>
                    </button>
                  )
                })}
                <label
                  className="group relative flex size-11 cursor-pointer items-center justify-center rounded-full sm:size-9"
                  title={t('settingsPanels.customColor')}
                >
                  <span className="flex size-7 items-center justify-center rounded-full border border-dashed border-[color-mix(in_srgb,var(--fg)_30%,transparent)] text-fg-muted transition group-hover:bg-tile">
                    <Palette className="size-3.5" />
                  </span>
                  <input
                    type="color"
                    value={appearance.accent}
                    onChange={(event) => updateAppearance({ accent: event.target.value })}
                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                    aria-label={t('settingsPanels.customColor')}
                  />
                </label>
                <span className="ml-auto font-mono text-[10px] uppercase text-fg-subtle">
                  {appearance.accent}
                </span>
              </div>
            </SettingsField>

            <SettingsField
              label={t('settingsPanels.cardOpacity')}
              description={t('settingsPanels.cardOpacityDescription')}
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
                aria-label={t('settingsPanels.cardOpacity')}
                onValueChange={([value]) => updateAppearance({ cardOpacity: value })}
              />
            </SettingsField>
          </SettingsRowList>
        </SettingsCard>
      </SettingsSection>

      <SettingsSection
        title={t('settingsPanels.visualTuning')}
        description={t('settingsPanels.visualTuningDescription')}
      >
        <SettingsCard>
          <SettingsRowList>
            {wallpaper.kind === 'color' ? null : (
              <SettingsField label={t('settingsPanels.overlay')}>
                <div className="flex items-center justify-end text-[11px] tabular text-fg-muted">
                  {appearance.overlayOpacity}%
                </div>
                <Slider
                  className="min-h-11"
                  value={[appearance.overlayOpacity]}
                  min={0}
                  max={80}
                  step={1}
                  aria-label={t('settingsPanels.overlay')}
                  onValueChange={([value]) => updateAppearance({ overlayOpacity: value })}
                />
              </SettingsField>
            )}

            <SettingsField label={wallpaper.kind === 'color' ? t('settingsPanels.colorBlurLabel') : t('settingsPanels.blur')}>
              <div className="flex items-center justify-end text-[11px] tabular text-fg-muted">
                {appearance.blur}px
              </div>
                <Slider
                  className="min-h-11"
                  value={[appearance.blur]}
                  min={0}
                  max={wallpaper.kind === 'color' ? 40 : 24}
                  step={1}
                  aria-label={wallpaper.kind === 'color' ? t('settingsPanels.colorBlurLabel') : t('settingsPanels.blur')}
                  onValueChange={([value]) => updateAppearance({ blur: value })}
                />
            </SettingsField>

            {wallpaper.kind === 'color' ? null : (
              <SettingsField label={t('settingsPanels.fill')}>
                <SegmentedControl<WallpaperFit>
                  value={appearance.fit}
                  onChange={(value) => updateAppearance({ fit: value })}
                  options={[
                    { value: 'cover', label: t('settingsPanels.cover') },
                    { value: 'contain', label: t('settingsPanels.contain') },
                  ]}
                />
              </SettingsField>
            )}
          </SettingsRowList>
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title={t('settingsPanels.homeLayout')}>
        <SettingsCard>
          <SettingsRowList>
            <SettingsRow
              label={t('settingsPanels.showNav')}
              description={t('settingsPanels.showNavDescription')}
            >
              <Switch
                checked={layout.showNavOnHome}
                onCheckedChange={(checked) => updateLayout({ showNavOnHome: checked })}
              />
            </SettingsRow>
            <SettingsRow
              label={t('settingsPanels.showFrequent')}
              description={t('settingsPanels.showFrequentDescription')}
            >
              <Switch
                checked={layout.showFrequent !== false}
                onCheckedChange={(checked) => updateLayout({ showFrequent: checked })}
              />
            </SettingsRow>
            <SettingsRow
              label={t('settingsPanels.showBrand')}
              description={t('settingsPanels.showBrandDescription')}
            >
              <Switch
                checked={layout.showBrand !== false}
                onCheckedChange={(checked) => updateLayout({ showBrand: checked })}
              />
            </SettingsRow>
          </SettingsRowList>
        </SettingsCard>
      </SettingsSection>

      <FaviconSettingsSection />
    </div>
  )
}
