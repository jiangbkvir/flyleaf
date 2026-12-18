import { lazy } from 'react'

export type { SettingsTab } from './SettingsSheet'

export const SettingsSheet = lazy(() =>
  import('./SettingsSheet').then((module) => ({ default: module.SettingsSheet })),
)

export function preloadSettingsSheet() {
  return import('./SettingsSheet')
}
