export type WallpaperKind =
  | 'official'
  | 'bing'
  | 'dynamic'
  | 'color'
  | 'custom-image'
  | 'custom-video'

export type SchemeMode = 'auto' | 'light' | 'dark'
export type BackgroundEffect = 'none' | 'soft' | 'aurora' | 'dusk' | 'diffuse' | 'paper'
export type WallpaperFit = 'cover' | 'contain'

export interface WallpaperState {
  kind: WallpaperKind
  id: string
  url?: string
  poster?: string
  color?: string
  title?: string
}

export interface FavoriteWallpaper extends WallpaperState {
  savedAt: number
}

export interface BingWallpaper {
  id: string
  url: string
  title: string
  copyright: string
  date: string
}

export interface WallpaperItem {
  key: string
  kind: WallpaperKind
  id: string
  title: string
  subtitle?: string
  url?: string
  poster?: string
  color?: string
  tag?: string
}

export interface WallpaperTheme {
  id: BackgroundEffect
  name: string
  description: string
  gradient: string
}
