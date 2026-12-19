export function stableValue(value: unknown) {
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

export function sameValue(left: unknown, right: unknown) {
  return left === right || stableValue(left) === stableValue(right)
}

export function pickChanged<T>(base: T, current: T, incoming: T): T {
  if (sameValue(current, incoming)) return current
  if (sameValue(base, current)) return incoming
  if (sameValue(base, incoming)) return current
  return incoming
}

export function pickRequired<T>(
  base: T | undefined,
  current: T,
  incoming: T,
): T {
  if (sameValue(current, incoming)) return current
  if (base !== undefined && sameValue(base, current)) return incoming
  if (base !== undefined && sameValue(base, incoming)) return current
  if (base === undefined && incoming === undefined) return current
  return incoming
}

export function mergeEntity<T>(
  base: T | undefined,
  current: T | undefined,
  incoming: T | undefined,
  merge: (base: T | undefined, current: T, incoming: T) => T,
): T | undefined {
  if (current === undefined && incoming === undefined) return undefined
  if (current === undefined) {
    if (base !== undefined && sameValue(base, incoming)) return undefined
    return incoming
  }
  if (incoming === undefined) {
    if (base !== undefined && sameValue(base, current)) return undefined
    return current
  }
  if (sameValue(current, incoming)) return current
  if (base !== undefined && sameValue(base, current)) return incoming
  if (base !== undefined && sameValue(base, incoming)) return current
  return merge(base, current, incoming)
}

export function mergeKeyedList<T>(
  base: T[] | undefined,
  current: T[],
  incoming: T[],
  keyOf: (item: T) => string,
  merge: (base: T | undefined, current: T, incoming: T) => T,
): T[] {
  const baseMap = new Map((base ?? []).map((item) => [keyOf(item), item]))
  const currentMap = new Map(current.map((item) => [keyOf(item), item]))
  const incomingMap = new Map(incoming.map((item) => [keyOf(item), item]))
  const keys: string[] = []
  const seen = new Set<string>()
  for (const item of [...current, ...incoming, ...(base ?? [])]) {
    const key = keyOf(item)
    if (seen.has(key)) continue
    seen.add(key)
    keys.push(key)
  }
  return keys.flatMap((key) => {
    const merged = mergeEntity(
      baseMap.get(key),
      currentMap.get(key),
      incomingMap.get(key),
      merge,
    )
    return merged === undefined ? [] : [merged]
  })
}

export function mergeStringSets(
  base: string[] | undefined,
  current: string[],
  incoming: string[],
): string[] {
  const baseSet = new Set(base ?? [])
  const currentSet = new Set(current)
  const incomingSet = new Set(incoming)
  const result = (base ?? []).filter(
    (value) => currentSet.has(value) && incomingSet.has(value),
  )
  const seen = new Set(result)
  for (const value of [...incoming, ...current]) {
    if (baseSet.has(value) || seen.has(value)) continue
    seen.add(value)
    result.push(value)
  }
  return result
}
