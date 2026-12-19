import {
  isLocalePreference,
  SOURCE_LOCALE,
} from '@/lib/i18n/locales'
import type { LocalePreference } from '@/types'
import { STORAGE_KEYS } from './storage'

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function hasExistingFlyleafData() {
  if (!canUseStorage()) return false
  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index)
      if (
        key &&
        key.startsWith('flyleaf.') &&
        key !== STORAGE_KEYS.locale
      ) {
        return true
      }
    }
  } catch {
    return false
  }
  return false
}

export function readLocalePreference(): LocalePreference | null {
  if (!canUseStorage()) return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.locale)
    return isLocalePreference(raw) ? raw : null
  } catch {
    return null
  }
}

export function writeLocalePreference(preference: LocalePreference) {
  if (!canUseStorage()) return
  try {
    window.localStorage.setItem(STORAGE_KEYS.locale, preference)
  } catch {
    // The active language still works for this session when storage is unavailable.
  }
}

export function initializeLocalePreference({
  persist = true,
  readStored = persist,
}: {
  persist?: boolean
  readStored?: boolean
} = {}): LocalePreference {
  let preference: LocalePreference = 'system'
  if (readStored) {
    preference =
      readLocalePreference() ??
      (hasExistingFlyleafData() ? SOURCE_LOCALE : 'system')
  }
  if (persist) writeLocalePreference(preference)
  return preference
}
