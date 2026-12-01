import type { Settings } from '@/types'

export const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  clock: {
    showTime: true,
    showDate: true,
    showSeconds: true,
    showWeekday: true,
    hour12: false,
    dateFormat: 'monthDay',
    showLunar: true,
    template: 'card',
  },
  search: {
    openInNewTab: true,
    engineId: 'baidu',
    showEngineName: false,
  },
  layout: {
    showNavOnHome: true,
  },
  appearance: {
    scheme: 'auto',
    accent: '#5db31f',
    effect: 'soft',
    overlayOpacity: 30,
    blur: 0,
    fit: 'cover',
    wallpaper: {
      kind: 'official',
      id: 'official:dawn-ridge',
      url: '/wallpapers/official/dawn-ridge.svg',
      title: '晨雾山脊',
    },
    favorites: [],
  },
}
