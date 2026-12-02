import type { BackgroundEffect, WallpaperItem, WallpaperState } from '@/types'

export interface WallpaperGridCommon {
  effect: BackgroundEffect
  blur: number
  isActive: (state: WallpaperState) => boolean
  isFavorite: (state: WallpaperState) => boolean
  onApplyItem: (item: WallpaperItem) => void
  onToggleFavorite: (state: WallpaperState) => void
}
