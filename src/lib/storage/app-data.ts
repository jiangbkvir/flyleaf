import { boardDataSchema, toolsDataSchema } from './schema'
import {
  STORAGE_KEYS,
  markDocumentFallback,
  readDocumentFallbackAt,
  readDocumentFallbackGeneration,
  readLegacyBoard,
  writeLegacyBoard,
} from './storage'
import {
  clearDocuments,
  getKnownDocumentGeneration,
  readDocument,
  writeDocument,
  type DocumentClearResult,
  type DocumentReadResult,
  type DocumentWriteReason,
} from './document-store'
import {
  emptyToolsData,
  readLegacyToolsData,
  writeToolsData,
} from '@/lib/model/tools/data'
import { TOOLS_LAYOUT_KEY } from '@/lib/model/tools/layout'
import { TOOLS_DATA_KEY } from '@/lib/model/tools/data'
import { emptyBoard } from '@/lib/model/board/board'
import type { BoardData, ToolsData } from '@/types'
import { mergeBoardData } from './board-merge'
import { mergeToolsData } from './tools-merge'
import { sameValue } from './merge-utils'

export interface LoadDocumentOptions {
  preferLegacy?: boolean
}

export type SaveDocumentResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason?: DocumentWriteReason }

interface LegacySnapshot {
  raw: string | null
  mark: string | null
  generation: string | null
}

interface ToolsLegacySnapshot extends LegacySnapshot {
  layoutRaw: string | null
}

interface LegacyBoardData {
  data: BoardData
  snapshot: LegacySnapshot
}

interface LegacyToolsData {
  data: ToolsData
  snapshot: ToolsLegacySnapshot
}

const LEGACY_DOCUMENT_KEYS = [
  STORAGE_KEYS.board,
  TOOLS_DATA_KEY,
  TOOLS_LAYOUT_KEY,
  STORAGE_KEYS.bing,
  STORAGE_KEYS.boardFallbackAt,
  STORAGE_KEYS.boardFallbackGeneration,
  STORAGE_KEYS.toolsFallbackAt,
  STORAGE_KEYS.toolsFallbackGeneration,
  STORAGE_KEYS.bingFallbackAt,
  STORAGE_KEYS.bingFallbackGeneration,
] as const

function readRaw(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function removeRawIfUnchanged(key: string, expected: string | null) {
  try {
    if (window.localStorage.getItem(key) === expected) {
      window.localStorage.removeItem(key)
    }
  } catch {
    // IndexedDB already holds the migrated copy.
  }
}

function snapshotLegacyBoard(): LegacySnapshot {
  return {
    raw: readRaw(STORAGE_KEYS.board),
    mark: readRaw(STORAGE_KEYS.boardFallbackAt),
    generation: readRaw(STORAGE_KEYS.boardFallbackGeneration),
  }
}

function snapshotLegacyTools(): ToolsLegacySnapshot {
  return {
    raw: readRaw(TOOLS_DATA_KEY),
    layoutRaw: readRaw(TOOLS_LAYOUT_KEY),
    mark: readRaw(STORAGE_KEYS.toolsFallbackAt),
    generation: readRaw(STORAGE_KEYS.toolsFallbackGeneration),
  }
}

function removeLegacyBoardIfUnchanged(snapshot: LegacySnapshot) {
  removeRawIfUnchanged(STORAGE_KEYS.board, snapshot.raw)
  removeRawIfUnchanged(STORAGE_KEYS.boardFallbackAt, snapshot.mark)
  removeRawIfUnchanged(
    STORAGE_KEYS.boardFallbackGeneration,
    snapshot.generation,
  )
}

function removeLegacyToolsIfUnchanged(snapshot: ToolsLegacySnapshot) {
  removeRawIfUnchanged(TOOLS_DATA_KEY, snapshot.raw)
  removeRawIfUnchanged(TOOLS_LAYOUT_KEY, snapshot.layoutRaw)
  removeRawIfUnchanged(STORAGE_KEYS.toolsFallbackAt, snapshot.mark)
  removeRawIfUnchanged(
    STORAGE_KEYS.toolsFallbackGeneration,
    snapshot.generation,
  )
}

function fallbackMarkAt(mark: string | null) {
  const value = Number(mark)
  return Number.isFinite(value) && value > 0 ? value : 0
}

function fallbackIsNewer(mark: string | null, updatedAt?: number) {
  const at = fallbackMarkAt(mark)
  return at > 0 && at >= (updatedAt ?? 0)
}

function isFallbackNewer(name: 'board' | 'tools' | 'bing', updatedAt?: number) {
  const mark = readDocumentFallbackAt(name)
  return mark > 0 && mark >= (updatedAt ?? 0)
}

function fallbackBelongsToGeneration(
  name: 'board' | 'tools' | 'bing',
  generation: number | undefined,
) {
  if (generation === undefined) return true
  return readDocumentFallbackGeneration(name) === generation
}

function discardLegacyBoardFallback(snapshot: LegacySnapshot) {
  removeLegacyBoardIfUnchanged(snapshot)
}

function discardLegacyToolsFallback(snapshot: ToolsLegacySnapshot) {
  removeLegacyToolsIfUnchanged(snapshot)
}

function removeSavedLegacyBoard(
  snapshot: LegacySnapshot,
  saved: BoardData,
  updatedAt: number | undefined,
) {
  if (
    readRaw(STORAGE_KEYS.board) !== snapshot.raw ||
    readRaw(STORAGE_KEYS.boardFallbackAt) !== snapshot.mark ||
    readRaw(STORAGE_KEYS.boardFallbackGeneration) !== snapshot.generation
  ) {
    return
  }
  const rawMatches = sameValue(snapshot.raw, JSON.stringify(saved))
  const markIsOld =
    fallbackMarkAt(snapshot.mark) === 0 ||
    fallbackMarkAt(snapshot.mark) <= (updatedAt ?? 0)
  if (rawMatches || markIsOld) removeLegacyBoardIfUnchanged(snapshot)
}

function removeSavedLegacyTools(
  snapshot: ToolsLegacySnapshot,
  saved: ToolsData,
  updatedAt: number | undefined,
) {
  if (
    readRaw(TOOLS_DATA_KEY) !== snapshot.raw ||
    readRaw(TOOLS_LAYOUT_KEY) !== snapshot.layoutRaw ||
    readRaw(STORAGE_KEYS.toolsFallbackAt) !== snapshot.mark ||
    readRaw(STORAGE_KEYS.toolsFallbackGeneration) !== snapshot.generation
  ) {
    return
  }
  const rawMatches = sameValue(snapshot.raw, JSON.stringify(saved))
  const markIsOld =
    fallbackMarkAt(snapshot.mark) === 0 ||
    fallbackMarkAt(snapshot.mark) <= (updatedAt ?? 0)
  if (rawMatches || markIsOld) removeLegacyToolsIfUnchanged(snapshot)
}

async function repairBoard(
  legacy: BoardData,
  snapshot: LegacySnapshot,
  stored: DocumentReadResult<BoardData>,
) {
  let expectedRevision = stored.revision ?? 0
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const migrated = await writeDocument<BoardData>('board', legacy, {
      expectedRevision,
    })
    if (migrated.ok) {
      removeLegacyBoardIfUnchanged(snapshot)
      return migrated.data ?? legacy
    }
    if (migrated.reason === 'reset') {
      const latest = await readDocument('board', boardDataSchema)
      return latest.status === 'ok' && latest.data ? latest.data : emptyBoard()
    }
    if (migrated.reason !== 'conflict') return legacy
    const latest = await readDocument('board', boardDataSchema)
    if (latest.status === 'ok' && latest.data) {
      if (sameValue(latest.data, legacy)) {
        removeLegacyBoardIfUnchanged(snapshot)
        return latest.data
      }
      if (!fallbackIsNewer(snapshot.mark, latest.updatedAt)) {
        removeLegacyBoardIfUnchanged(snapshot)
        return latest.data
      }
      expectedRevision = latest.revision ?? 0
      continue
    }
    expectedRevision = latest.revision ?? 0
  }
  return legacy
}

async function repairTools(
  legacy: ToolsData,
  snapshot: ToolsLegacySnapshot,
  stored: DocumentReadResult<ToolsData>,
) {
  let expectedRevision = stored.revision ?? 0
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const migrated = await writeDocument<ToolsData>('tools', legacy, {
      expectedRevision,
    })
    if (migrated.ok) {
      removeLegacyToolsIfUnchanged(snapshot)
      return migrated.data ?? legacy
    }
    if (migrated.reason === 'reset') {
      const latest = await readDocument('tools', toolsDataSchema)
      return latest.status === 'ok' && latest.data
        ? latest.data
        : emptyToolsData()
    }
    if (migrated.reason !== 'conflict') return legacy
    const latest = await readDocument('tools', toolsDataSchema)
    if (latest.status === 'ok' && latest.data) {
      if (sameValue(latest.data, legacy)) {
        removeLegacyToolsIfUnchanged(snapshot)
        return latest.data
      }
      if (!fallbackIsNewer(snapshot.mark, latest.updatedAt)) {
        removeLegacyToolsIfUnchanged(snapshot)
        return latest.data
      }
      expectedRevision = latest.revision ?? 0
      continue
    }
    expectedRevision = latest.revision ?? 0
  }
  return legacy
}

function readBoardFallback(generation: number | undefined): LegacyBoardData | null {
  const snapshot = snapshotLegacyBoard()
  if (!fallbackBelongsToGeneration('board', generation)) {
    discardLegacyBoardFallback(snapshot)
    return null
  }
  const legacy = readLegacyBoard()
  return legacy.status === 'ok' && legacy.data
    ? { data: legacy.data, snapshot }
    : null
}

function readToolsFallback(generation: number | undefined): LegacyToolsData | null {
  const snapshot = snapshotLegacyTools()
  if (!fallbackBelongsToGeneration('tools', generation)) {
    discardLegacyToolsFallback(snapshot)
    return null
  }
  const legacy = readLegacyToolsData()
  return legacy.status === 'ok' && legacy.data
    ? { data: legacy.data, snapshot }
    : null
}

export async function loadBoardData(
  options: LoadDocumentOptions = {},
): Promise<BoardData> {
  const stored = await readDocument('board', boardDataSchema)
  const legacy = readBoardFallback(stored.generation)
  const preferLegacy =
    options.preferLegacy ||
    (stored.status === 'ok' &&
      Boolean(legacy) &&
      isFallbackNewer('board', stored.updatedAt))

  if (stored.status === 'ok' && stored.data && !preferLegacy) {
    discardLegacyBoardFallback(snapshotLegacyBoard())
    return stored.data
  }
  if (legacy) return repairBoard(legacy.data, legacy.snapshot, stored)
  return stored.status === 'ok' && stored.data ? stored.data : emptyBoard()
}

export async function loadToolsData(
  options: LoadDocumentOptions = {},
): Promise<ToolsData> {
  const stored = await readDocument('tools', toolsDataSchema)
  const legacy = readToolsFallback(stored.generation)
  const preferLegacy =
    options.preferLegacy ||
    (stored.status === 'ok' &&
      Boolean(legacy) &&
      isFallbackNewer('tools', stored.updatedAt))

  if (stored.status === 'ok' && stored.data && !preferLegacy) {
    discardLegacyToolsFallback(snapshotLegacyTools())
    return stored.data
  }
  if (legacy) return repairTools(legacy.data, legacy.snapshot, stored)
  return stored.status === 'ok' && stored.data ? stored.data : emptyToolsData()
}

export async function saveBoardData(
  data: BoardData,
  base?: BoardData,
): Promise<SaveDocumentResult<BoardData>> {
  const snapshot = snapshotLegacyBoard()
  const result = await writeDocument<BoardData>('board', data, {
    base,
    merge: mergeBoardData,
  })
  if (result.ok) {
    const saved = result.data ?? data
    removeSavedLegacyBoard(snapshot, saved, result.updatedAt)
    return { ok: true, data: saved }
  }
  if (result.reason !== 'reset' && writeLegacyBoard(data)) {
    markDocumentFallback('board', Date.now(), result.generation)
  }
  return { ok: false, reason: result.reason }
}

export async function saveToolsData(
  data: ToolsData,
  base?: ToolsData,
): Promise<SaveDocumentResult<ToolsData>> {
  const snapshot = snapshotLegacyTools()
  const result = await writeDocument<ToolsData>('tools', data, {
    base,
    merge: mergeToolsData,
  })
  if (result.ok) {
    const saved = result.data ?? data
    removeSavedLegacyTools(snapshot, saved, result.updatedAt)
    return { ok: true, data: saved }
  }
  if (result.reason !== 'reset' && writeToolsData(data)) {
    markDocumentFallback('tools', Date.now(), result.generation)
  }
  return { ok: false, reason: result.reason }
}

export function flushBoardFallback(data: BoardData) {
  if (writeLegacyBoard(data)) {
    markDocumentFallback('board', Date.now(), getKnownDocumentGeneration())
  }
}

export function flushToolsFallback(data: ToolsData) {
  if (writeToolsData(data)) {
    markDocumentFallback('tools', Date.now(), getKnownDocumentGeneration())
  }
}

function snapshotLegacyDocuments() {
  if (typeof window === 'undefined') return null
  try {
    return new Map(
      LEGACY_DOCUMENT_KEYS.map((key) => [
        key,
        window.localStorage.getItem(key),
      ]),
    )
  } catch {
    return null
  }
}

function removeLegacyDocuments() {
  try {
    LEGACY_DOCUMENT_KEYS.forEach((key) => window.localStorage.removeItem(key))
  } catch {
    // IndexedDB cleanup remains the primary reset path.
  }
}

function restoreLegacyDocuments(snapshot: Map<string, string | null>) {
  try {
    snapshot.forEach((value, key) => {
      if (value === null) {
        window.localStorage.removeItem(key)
      } else {
        window.localStorage.setItem(key, value)
      }
    })
  } catch {
    // The reset result remains a failure; the UI reports it to the user.
  }
}

export function clearLocalDocumentFallbacks() {
  removeLegacyDocuments()
}

export async function clearAppDocuments(): Promise<DocumentClearResult> {
  const snapshot = snapshotLegacyDocuments()
  removeLegacyDocuments()
  const result = await clearDocuments()
  if (!result?.ok && snapshot) restoreLegacyDocuments(snapshot)
  return result ?? { ok: false, reason: 'error' }
}
