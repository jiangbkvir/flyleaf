import type { BackgroundEffect, WallpaperTheme } from '@/types'
import type { CSSProperties } from 'react'

export const ACCENT_PRESETS = [
  { id: 'lime', name: '青柠', hex: '#5DB31F' },
  { id: 'orange', name: '活力橙', hex: '#FF5B1F' },
  { id: 'amber', name: '琥珀', hex: '#E89B0C' },
  { id: 'rose', name: '樱桃', hex: '#EC4466' },
  { id: 'violet', name: '葡萄', hex: '#8B5CF6' },
  { id: 'ocean', name: '海蓝', hex: '#2F7BF6' },
  { id: 'teal', name: '青碧', hex: '#0FA595' },
] as const

export const BACKGROUND_EFFECTS: WallpaperTheme[] = [
  {
    id: 'none',
    name: '无',
    description: '只有干净的纯色，不加模糊叠层',
    gradient: '',
  },
  {
    id: 'soft',
    name: '柔光',
    description: '柔和光晕，干净通透',
    gradient: '',
  },
  {
    id: 'aurora',
    name: '极光',
    description: '流动的冷色光谱',
    gradient: '',
  },
  {
    id: 'dusk',
    name: '暮光',
    description: '暮色渐层，安静克制',
    gradient: '',
  },
  {
    id: 'diffuse',
    name: '弥散',
    description: '大颗粒弥散色块',
    gradient: '',
  },
  {
    id: 'paper',
    name: '素纸',
    description: '温润纸感，低饱和',
    gradient: '',
  },
]

export function effectStyle(effect: BackgroundEffect, accent: string): CSSProperties {
  switch (effect) {
    default:
      return {}
    case 'aurora':
      return {
        backgroundImage: `
          radial-gradient(54% 42% at 12% 10%, color-mix(in srgb, ${accent} 46%, white) 0%, transparent 62%),
          radial-gradient(48% 38% at 88% 6%, color-mix(in srgb, #48b7ff 38%, ${accent}) 0%, transparent 64%),
          radial-gradient(58% 46% at 62% 100%, color-mix(in srgb, #be68ff 30%, ${accent}) 0%, transparent 66%)
        `,
      }
    case 'dusk':
      return {
        backgroundImage: `
          radial-gradient(72% 54% at 76% 8%, color-mix(in srgb, ${accent} 52%, #ffb17a) 0%, transparent 68%),
          radial-gradient(60% 48% at 18% 92%, color-mix(in srgb, ${accent} 42%, #6b3f3b) 0%, transparent 70%)
        `,
      }
    case 'diffuse':
      return {
        backgroundImage: `
          radial-gradient(44% 40% at 20% 24%, color-mix(in srgb, ${accent} 54%, white) 0%, transparent 64%),
          radial-gradient(38% 36% at 78% 30%, color-mix(in srgb, #66a0ff 38%, ${accent}) 0%, transparent 68%),
          radial-gradient(44% 40% at 56% 86%, color-mix(in srgb, #ff9a6c 34%, ${accent}) 0%, transparent 66%)
        `,
      }
    case 'paper':
      return {
        backgroundImage: `
          radial-gradient(80% 62% at 18% 8%, rgba(255, 255, 255, 0.5) 0%, transparent 58%),
          radial-gradient(72% 56% at 90% 90%, color-mix(in srgb, ${accent} 24%, transparent) 0%, transparent 66%)
        `,
      }
    case 'soft':
      return {
        backgroundImage: `
          radial-gradient(80% 62% at 16% 4%, color-mix(in srgb, ${accent} 34%, white) 0%, transparent 64%),
          radial-gradient(72% 56% at 88% 10%, color-mix(in srgb, ${accent} 42%, white) 0%, transparent 64%),
          radial-gradient(86% 66% at 48% 100%, color-mix(in srgb, ${accent} 52%, black) 0%, transparent 72%)
        `,
      }
  }
}
