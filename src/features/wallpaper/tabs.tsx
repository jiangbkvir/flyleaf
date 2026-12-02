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
  label: string
  icon: ReactNode
}> = [
  { id: 'official', label: '官方壁纸', icon: <ImageIcon className="size-3.5" /> },
  { id: 'bing', label: '必应壁纸', icon: <CloudSun className="size-3.5" /> },
  { id: 'dynamic', label: '动态壁纸', icon: <Clapperboard className="size-3.5" /> },
  { id: 'color', label: '纯色', icon: <Palette className="size-3.5" /> },
  { id: 'custom', label: '自定义壁纸', icon: <Upload className="size-3.5" /> },
  { id: 'favorites', label: '我的收藏', icon: <Heart className="size-3.5" /> },
  { id: 'params', label: '参数设置', icon: <SlidersHorizontal className="size-3.5" /> },
]
