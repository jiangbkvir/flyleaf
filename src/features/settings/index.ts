import { lazy } from 'react'

export { ShortcutSettingsSection } from './general/ShortcutSettingsSection'
export { TabSettingsSection } from './appearance/TabSettingsSection'
export type { SettingsTab } from './SettingsSheet'

export const SettingsSheet = lazy(() =>
  import('./SettingsSheet').then((module) => ({ default: module.SettingsSheet })),
)

export function preloadSettingsSheet() {
  return import('./SettingsSheet')
}
