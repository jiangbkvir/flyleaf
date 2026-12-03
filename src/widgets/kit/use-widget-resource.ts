import { useCallback, useEffect, useReducer, useRef } from 'react'

interface ResourceEntry<T> {
  data?: T
  error?: unknown
  updatedAt: number
  promise?: Promise<T>
  listeners: Set<() => void>
}

export interface WidgetResourceOptions<T> {
  key: string
  fetcher: () => Promise<T>
  ttlMs?: number
  intervalMs?: number
  enabled?: boolean
}

export interface WidgetResourceResult<T> {
  data?: T
  error?: unknown
  loading: boolean
  refreshing: boolean
  refresh: () => void
}

const cache = new Map<string, ResourceEntry<unknown>>()

function entryOf<T>(key: string): ResourceEntry<T> {
  let entry = cache.get(key) as ResourceEntry<T> | undefined
  if (!entry) {
    entry = { updatedAt: 0, listeners: new Set() }
    cache.set(key, entry as ResourceEntry<unknown>)
  }
  return entry
}

function notify(entry: ResourceEntry<unknown>) {
  entry.listeners.forEach((listener) => listener())
}

function load<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const entry = entryOf<T>(key)
  if (entry.promise) return entry.promise

  entry.error = undefined
  const task = fetcher()
    .then((data) => {
      entry.data = data
      entry.error = undefined
      entry.updatedAt = Date.now()
      return data
    })
    .catch((error: unknown) => {
      entry.error = error
      entry.updatedAt = Date.now()
      throw error
    })
    .finally(() => {
      entry.promise = undefined
      notify(entry as ResourceEntry<unknown>)
    })

  entry.promise = task
  notify(entry as ResourceEntry<unknown>)
  return task
}

export function clearWidgetResourceCache() {
  cache.clear()
}

export function useWidgetResource<T>({
  key,
  fetcher,
  ttlMs = 5 * 60 * 1000,
  intervalMs = 0,
  enabled = true,
}: WidgetResourceOptions<T>): WidgetResourceResult<T> {
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher
  const [, forceRender] = useReducer((value: number) => value + 1, 0)
  const entry = entryOf<T>(key)

  useEffect(() => {
    if (!enabled) return
    const current = entryOf<T>(key)
    const listener = () => forceRender()
    current.listeners.add(listener)

    const stale = current.data === undefined || Date.now() - current.updatedAt > ttlMs
    if (stale && !current.promise) {
      void load(key, () => fetcherRef.current()).catch(() => undefined)
    }

    return () => {
      current.listeners.delete(listener)
    }
  }, [key, enabled, ttlMs])

  useEffect(() => {
    if (!enabled || intervalMs <= 0) return
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return
      void load(key, () => fetcherRef.current()).catch(() => undefined)
    }, intervalMs)
    return () => window.clearInterval(timer)
  }, [key, enabled, intervalMs])

  const refresh = useCallback(() => {
    void load(key, () => fetcherRef.current()).catch(() => undefined)
  }, [key])

  return {
    data: entry.data,
    error: entry.error,
    loading: enabled && entry.data === undefined && entry.error === undefined,
    refreshing: enabled && entry.promise !== undefined,
    refresh,
  }
}
