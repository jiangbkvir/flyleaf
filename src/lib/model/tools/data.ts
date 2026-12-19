import type { ToolCardConfig, ToolLayoutItem, ToolPageData, ToolsData } from '@/types'
import { readCountdownItems } from '@/lib/model/widgets/countdown'
import { normalizeWeatherCity } from '@/lib/api/weather'
import type { LegacyReadResult } from '@/lib/storage/legacy-read'
import {
  cardTypeOf,
  readToolsStore,
  TOOLS_LAYOUT_KEY,
  type ToolsStore,
} from './layout'

export const TOOLS_DATA_KEY = 'flyleaf.v1.tools'

export const LEGACY_WEATHER_CITY_KEY = ['flyleaf', 'weather', 'city', 'v1'].join('.')

export function emptyToolsData(): ToolsData {
  return { schemaVersion: 1, pages: [], activePageId: '', cards: {} }
}

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function parseLayout(list: unknown): ToolLayoutItem[] {
  if (!Array.isArray(list)) return []
  return list.flatMap((item): ToolLayoutItem[] => {
    if (!item || typeof item !== 'object') return []
    const record = item as Record<string, unknown>
    if (typeof record.i !== 'string' || !record.i) return []
    const children = Array.isArray(record.children)
      ? record.children.filter((value): value is string => typeof value === 'string' && value.length > 0)
      : undefined
    const activeId =
      typeof record.activeId === 'string' && record.activeId ? record.activeId : undefined
    return [
      {
        i: record.i,
        x: Number.isFinite(record.x) ? Number(record.x) : 0,
        y: Number.isFinite(record.y) ? Number(record.y) : 0,
        w: Number.isFinite(record.w) ? Number(record.w) : 4,
        h: Number.isFinite(record.h) ? Number(record.h) : 3,
        ...(children && children.length > 0 ? { children } : {}),
        ...(activeId ? { activeId } : {}),
      },
    ]
  })
}

function parsePages(raw: unknown): ToolPageData[] {
  if (!Array.isArray(raw)) return []
  const used = new Set<string>()
  const pages: ToolPageData[] = []
  raw.forEach((item, index) => {
    if (!item || typeof item !== 'object') return
    const record = item as Record<string, unknown>
    let id =
      typeof record.id === 'string' && record.id.trim()
        ? record.id.trim()
        : `page-${index + 1}`
    while (used.has(id)) id = `${id}-${index + 1}`
    used.add(id)
    pages.push({
      id,
      title:
        typeof record.title === 'string' && record.title.trim()
          ? record.title.trim()
          : undefined,
      layout: parseLayout(record.layout),
      hidden: Array.isArray(record.hidden)
        ? record.hidden.filter((value): value is string => typeof value === 'string')
        : [],
    })
  })
  return pages
}

function parseCards(raw: unknown): Record<string, ToolCardConfig> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const cards: Record<string, ToolCardConfig> = {}
  Object.entries(raw as Record<string, unknown>).forEach(([instanceId, value]) => {
    if (!instanceId || !value || typeof value !== 'object' || Array.isArray(value)) return
    const record = value as Record<string, unknown>
    if (typeof record.type !== 'string' || !record.type) return
    const name =
      typeof record.name === 'string' && record.name.trim() ? record.name.trim() : undefined
    cards[instanceId] = {
      type: record.type,
      ...(name ? { name } : {}),
      ...(typeof record.v === 'number' && Number.isFinite(record.v)
        ? { v: record.v }
        : {}),
      data:
        record.data && typeof record.data === 'object' && !Array.isArray(record.data)
          ? { ...(record.data as Record<string, unknown>) }
          : {},
    }
  })
  return cards
}

export function normalizeToolsData(raw: unknown): ToolsData {
  if (!raw || typeof raw !== 'object') return emptyToolsData()
  const record = raw as Record<string, unknown>
  const pages = parsePages(record.pages)
  const cards = parseCards(record.cards)
  if (pages.length === 0) {
    return { ...emptyToolsData(), cards }
  }
  const requestedActiveId =
    typeof record.activePageId === 'string' ? record.activePageId : ''
  return {
    schemaVersion: 1,
    pages,
    activePageId: pages.some((page) => page.id === requestedActiveId)
      ? requestedActiveId
      : pages[0].id,
    cards,
  }
}

function readLegacyWeatherCity(): string | null {
  try {
    const value = window.localStorage.getItem(LEGACY_WEATHER_CITY_KEY)
    return value && value.trim() ? normalizeWeatherCity(value) : null
  } catch {
    return null
  }
}

function migrateLegacyStore(store: ToolsStore, cards: Record<string, ToolCardConfig>): ToolsData {
  if (store.pages.length === 0) {
    return { ...emptyToolsData(), cards }
  }
  const instances = store.pages.flatMap((page) => page.layout.map((item) => item.i))
  const countdownId = instances.find((id) => cardTypeOf(id) === 'countdown')
  const weatherId = instances.find((id) => cardTypeOf(id) === 'weather')
  const nextCards = { ...cards }
  if (countdownId && !nextCards[countdownId]) {
    const items = readCountdownItems()
    if (items.length > 0) {
      nextCards[countdownId] = { type: 'countdown', data: { items } }
    }
  }
  if (weatherId && !nextCards[weatherId]) {
    const city = readLegacyWeatherCity()
    if (city) {
      nextCards[weatherId] = { type: 'weather', data: { city } }
    }
  }
  return {
    schemaVersion: 1,
    pages: store.pages,
    activePageId: store.activePageId || store.pages[0].id,
    cards: nextCards,
  }
}

export function readLegacyToolsData(): LegacyReadResult<ToolsData> {
  if (!canUseStorage()) return { status: 'unavailable', data: null }
  let raw: string | null
  let layoutRaw: string | null
  try {
    raw = window.localStorage.getItem(TOOLS_DATA_KEY)
    layoutRaw = window.localStorage.getItem(TOOLS_LAYOUT_KEY)
  } catch {
    return { status: 'unavailable', data: null }
  }
  if (raw !== null) {
    try {
      const parsed = JSON.parse(raw) as unknown
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { status: 'invalid', data: null }
      }
      return { status: 'ok', data: normalizeToolsData(parsed) }
    } catch {
      return { status: 'invalid', data: null }
    }
  }
  if (layoutRaw === null) return { status: 'missing', data: null }
  try {
    const parsed = JSON.parse(layoutRaw) as unknown
    if (!parsed || typeof parsed !== 'object') {
      return { status: 'invalid', data: null }
    }
  } catch {
    return { status: 'invalid', data: null }
  }
  return {
    status: 'ok',
    data: migrateLegacyStore(readToolsStore(), {}),
  }
}

export function readToolsData(): ToolsData {
  return readLegacyToolsData().data ?? emptyToolsData()
}

export function writeToolsData(data: ToolsData): boolean {
  if (!canUseStorage()) return false
  try {
    window.localStorage.setItem(TOOLS_DATA_KEY, JSON.stringify(data))
    return true
  } catch {
    // 本地存储不可用时忽略，页面仍可正常使用
    return false
  }
}

export function sanitizeToolCards(raw: unknown): Record<string, ToolCardConfig> {
  return parseCards(raw)
}

