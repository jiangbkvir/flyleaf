import type { ReactNode } from 'react'
import {
  Clapperboard,
  CloudSun,
  Heart,
  Image as ImageIcon,
  Palette,
  SlidersHorizontal,
  Upload,
} from 'lucide-react'

export type WallpaperTab =
  | 'official'
  | 'bing'
  | 'dynamic'
  | 'color'
  | 'custom'
  | 'favorites'
  | 'params'

export const WALLPAPER_TABS: Array<{
  id: WallpaperTab
  icon: ReactNode
}> = [
  { id: 'official', icon: <ImageIcon className="size-3.5" /> },
  { id: 'bing', icon: <CloudSun className="size-3.5" /> },
  { id: 'dynamic', icon: <Clapperboard className="size-3.5" /> },
  { id: 'color', icon: <Palette className="size-3.5" /> },
  { id: 'custom', icon: <Upload className="size-3.5" /> },
  { id: 'favorites', icon: <Heart className="size-3.5" /> },
  { id: 'params', icon: <SlidersHorizontal className="size-3.5" /> },
]
