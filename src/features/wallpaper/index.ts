import { lazy } from 'react'

export { BackgroundLayer } from './BackgroundLayer'
export { AccountBackgroundLayer } from './AccountBackgroundLayer'
export { wallpaperTitle } from './model/wallpaper-display'

export const WallpaperDialog = lazy(() =>
  import('./WallpaperDialog').then((module) => ({ default: module.WallpaperDialog })),
)

export function preloadWallpaperDialog() {
  return import('./WallpaperDialog')
}
