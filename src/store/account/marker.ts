export interface Marker {
  syncedAt: number
  signature: string
}

export function markerKey(userId: string) {
  return `flyleaf.v1.cloud.${userId}`
}

export function readMarker(userId: string): Marker | null {
  try {
    const raw = window.localStorage.getItem(markerKey(userId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Marker>
    if (typeof parsed.syncedAt !== 'number' || typeof parsed.signature !== 'string') {
      return null
    }
    return { syncedAt: parsed.syncedAt, signature: parsed.signature }
  } catch {
    return null
  }
}

export function writeMarker(userId: string, marker: Marker) {
  try {
    window.localStorage.setItem(markerKey(userId), JSON.stringify(marker))
  } catch {
    // localStorage may be unavailable in private mode.
  }
}
