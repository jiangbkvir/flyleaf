import { normalizeWeatherCity } from '@/lib/api/weather'

const WEATHER_LOCATE_KEY = 'flyleaf.weather-locate-attempted'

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

export async function locateCityFromPosition(): Promise<string | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return null
  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      timeout: 8000,
      maximumAge: 10 * 60 * 1000,
    })
  })
  const { latitude, longitude } = position.coords
  const response = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=zh`,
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
