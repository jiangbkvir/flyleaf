import { normalizeWeatherCity } from '@/lib/api/weather'
import type { SupportedLocale } from '@/types'

const WEATHER_LOCATE_KEY = 'flyleaf.weather-locate-attempted'

const LOCALITY_LANGUAGES: Record<SupportedLocale, string> = {
  'zh-CN': 'zh',
  'zh-TW': 'zh-Hant',
  'en-US': 'en',
  'ja-JP': 'ja',
}

export function weatherLocalityLanguage(locale: SupportedLocale): string {
  return LOCALITY_LANGUAGES[locale]
}

export function hasLocateAttempted(): boolean {
  try {
    return window.sessionStorage.getItem(WEATHER_LOCATE_KEY) === '1'
  } catch {
    return false
  }
}

export function markLocateAttempted() {
  try {
    window.sessionStorage.setItem(WEATHER_LOCATE_KEY, '1')
  } catch {
    // 忽略存储异常
  }
}

export async function locateCityFromPosition(
  locale: SupportedLocale = 'zh-CN',
): Promise<string | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return null
  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      timeout: 8000,
      maximumAge: 10 * 60 * 1000,
    })
  })
  const { latitude, longitude } = position.coords
  const response = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=${encodeURIComponent(weatherLocalityLanguage(locale))}`,
  )
  if (!response.ok) return null
  const payload = (await response.json()) as {
    city?: unknown
    locality?: unknown
    principalSubdivision?: unknown
  }
  for (const value of [payload.city, payload.locality, payload.principalSubdivision]) {
    if (typeof value === 'string' && value.trim()) return normalizeWeatherCity(value)
  }
  return null
}
