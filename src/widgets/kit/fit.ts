export function visibleListCount(
  availableHeight: number,
  rowHeight = 32,
  max = Number.POSITIVE_INFINITY,
  fallback = 6,
) {
  if (!Number.isFinite(availableHeight) || availableHeight <= 0) {
    return Math.max(1, Math.min(fallback, max))
  }
  const capacity = Math.max(1, Math.floor(availableHeight / rowHeight))
  return Math.max(1, Math.min(capacity, max))
}

export function dailyColumnCount(width: number) {
  if (!Number.isFinite(width) || width <= 0) return 2
  if (width >= 880) return 3
  if (width >= 460) return 2
  return 1
}

export function skeletonCount(
  availableHeight: number,
  columns = 1,
  max = 12,
  fallback = 6,
) {
  if (!Number.isFinite(availableHeight) || availableHeight <= 0) return fallback
  return Math.max(3, Math.min(max, Math.floor(availableHeight / 28) * columns))
}
