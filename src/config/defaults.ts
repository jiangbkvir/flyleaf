import type { Settings } from '@/types'
import { publicAsset } from '@/lib/platform/runtime'

export const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  clock: {
    showTime: true,
    showDate: true,
    showSeconds: false,
    showWeekday: true,
    hour12: false,
    dateFormat: 'monthDay',
    showLunar: true,
    template: 'plain',
    showClockFullscreenShortcut: true,
  },
  search: {
    openInNewTab: true,
    engineId: 'baidu',
    showEngineName: false,
  },
  layout: {
    showNavOnHome: true,
    showFrequent: true,
    showBrand: true,
  },
  shortcuts: {
    previous: { key: 'ArrowLeft', modifiers: [] },
    next: { key: 'ArrowRight', modifiers: [] },
    focusSearch: { key: '/', modifiers: [] },
  },
  quote: {
    showInSearch: true,
    api: 'https://api.diaomao.icu',
  },
  appearance: {
    scheme: 'dark',
    accent: '#5db31f',
    effect: 'soft',
    overlayOpacity: 30,
    blur: 0,
    cardOpacity: 100,
    fit: 'cover',
    wallpaper: {
      kind: 'official',
      id: 'dusk-mesh',
      url: publicAsset('/wallpapers/official/dusk-mesh.svg'),
      poster: publicAsset('/wallpapers/official/dusk-mesh.svg'),
      title: '暮色网格',
    },
    favorites: [],
  },
}
