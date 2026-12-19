import { useState } from 'react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import {
  useCustomMedia,
  type CustomMediaItem,
} from './hooks/use-custom-media'
import { useI18n } from '@/lib/i18n'
import { useIsMobile } from '@/lib/ui/use-media-query'
import { useApp } from '@/store/app-store'
import type { WallpaperItem, WallpaperState } from '@/types'
import { BingGrid } from './components/BingGrid'
import { ColorGrid } from './components/ColorGrid'
import { CurrentWallpaperBar } from './components/CurrentWallpaperBar'
import { CustomGrid } from './components/CustomGrid'
import { DynamicGrid } from './components/DynamicGrid'
import { FavoritesGrid } from './components/FavoritesGrid'
import { OfficialGrid } from './components/OfficialGrid'
import { ParamsPanel } from './components/ParamsPanel'
import { WallpaperTabNav } from './components/WallpaperTabNav'
import {
  typedWallpaperKey,
  wallpaperItemTitle,
} from './model/wallpaper-display'
import { type WallpaperTab } from './tabs'

export function WallpaperDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { settings, applyWallpaper, toggleFavoriteWallpaper, updateAppearance } = useApp()
  const { t } = useI18n()
  const { appearance } = settings
  const { wallpaper } = appearance
  const [tab, setTab] = useState<WallpaperTab>('official')
  const isMobile = useIsMobile()
  const custom = useCustomMedia(open && tab === 'custom')

  const isFavorite = (state: WallpaperState) =>
    appearance.favorites.some((item) => item.kind === state.kind && item.id === state.id)

  const isActive = (state: WallpaperState) =>
    wallpaper.kind === state.kind &&
    (state.kind === 'color' ? wallpaper.color === state.color : wallpaper.id === state.id)

  function applyState(state: WallpaperState, message: string) {
    applyWallpaper(state)
    toast.success(message)
  }

  function applyItem(item: WallpaperItem) {
    const state: WallpaperState =
      item.kind === 'color'
        ? {
            kind: 'color',
            id: item.color ?? item.id,
            color: item.color ?? item.id,
            title: item.title,
          }
        : {
            kind: item.kind,
            id: item.id,
            url: item.url,
            poster: item.poster,
            title: item.title,
          }
    applyWallpaper(state)
    toast.success(
      t(typedWallpaperKey('wallpaper.dialog.applied'), {
        name: wallpaperItemTitle(t, item),
      }),
    )
  }

  function applyCustom(item: CustomMediaItem) {
    applyWallpaper({
      kind: item.isVideo ? 'custom-video' : 'custom-image',
      id: `custom:${item.id}`,
      url: item.url,
      title: item.name,
    })
    toast.success(
      t(
        typedWallpaperKey(
          item.isVideo ? 'wallpaper.dialog.appliedVideo' : 'wallpaper.dialog.appliedImage',
        ),
      ),
    )
  }

  function removeCustom(item: CustomMediaItem) {
    if (wallpaper.id === `custom:${item.id}`) {
      applyWallpaper(DEFAULT_SETTINGS.appearance.wallpaper)
    }
    void custom.remove(item.id)
  }

  const commonGridProps = {
    effect: appearance.effect,
    blur: appearance.blur,
    isActive,
    isFavorite,
    onApplyItem: applyItem,
    onToggleFavorite: toggleFavoriteWallpaper,
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl p-0" layer={90} aria-describedby="wallpaper-desc">
        <div className="flex h-[min(86svh,780px)] flex-col">
          <DialogHeader className="border-b border-[var(--line)] px-5 py-4 md:px-6">
            <DialogTitle className="text-lg">
              {t(typedWallpaperKey('wallpaper.dialog.title'))}
            </DialogTitle>
            <DialogDescription id="wallpaper-desc" className="text-[11px]">
              {t(typedWallpaperKey('wallpaper.dialog.description'))}
            </DialogDescription>
            <CurrentWallpaperBar
              wallpaper={wallpaper}
              accent={appearance.accent}
              favorite={isFavorite(wallpaper)}
              onToggleFavorite={() => toggleFavoriteWallpaper(wallpaper)}
            />
          </DialogHeader>

          {isMobile ? (
            <WallpaperTabNav
              tab={tab}
              isMobile
              favoriteCount={appearance.favorites.length}
              customCount={custom.items.length}
              onChange={setTab}
            />
          ) : null}

          <div className="grid min-h-0 flex-1 md:grid-cols-[172px_minmax(0,1fr)]">
            {!isMobile ? (
              <WallpaperTabNav
                tab={tab}
                isMobile={false}
                favoriteCount={appearance.favorites.length}
                customCount={custom.items.length}
                onChange={setTab}
              />
            ) : null}

            <div
              key={tab}
              className="animate-tab-panel-in min-h-0 overflow-y-auto p-4 md:p-5"
            >
              {tab === 'official' ? <OfficialGrid {...commonGridProps} /> : null}

              {tab === 'bing' ? (
                <BingGrid
                  activeId={wallpaper.id}
                  isFavorite={isFavorite}
                  onFavorite={toggleFavoriteWallpaper}
                  onApply={(state) =>
                    applyState(
                      state,
                      t(typedWallpaperKey('wallpaper.dialog.appliedBing')),
                    )
                  }
                />
              ) : null}

              {tab === 'dynamic' ? <DynamicGrid {...commonGridProps} /> : null}

              {tab === 'color' ? (
                <ColorGrid
                  appearance={appearance}
                  wallpaper={wallpaper}
                  onApplyColor={(color, name) =>
                    applyWallpaper({ kind: 'color', id: color, color, title: name })
                  }
                  onEffectChange={(effect) => updateAppearance({ effect })}
                />
              ) : null}

              {tab === 'custom' ? (
                <CustomGrid
                  custom={custom}
                  appearance={appearance}
                  wallpaper={wallpaper}
                  isFavorite={isFavorite}
                  onApplyState={applyState}
                  onApplyCustom={applyCustom}
                  onToggleFavorite={toggleFavoriteWallpaper}
                  onRemoveCustom={removeCustom}
                />
              ) : null}

              {tab === 'favorites' ? (
                <FavoritesGrid
                  appearance={appearance}
                  favorites={appearance.favorites}
                  isActive={isActive}
                  onApply={(favorite) =>
                    applyState(
                      favorite,
                      t(typedWallpaperKey('wallpaper.dialog.appliedFavorite')),
                    )
                  }
                  onToggleFavorite={toggleFavoriteWallpaper}
                />
              ) : null}

              {tab === 'params' ? (
                <ParamsPanel
                  appearance={appearance}
                  wallpaper={wallpaper}
                  onUpdate={updateAppearance}
                />
              ) : null}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
