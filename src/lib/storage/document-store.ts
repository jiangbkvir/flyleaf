import { createStore, promisifyRequest } from 'idb-keyval'
import type { ZodType } from 'zod'

export type DocumentName = 'board' | 'tools' | 'bing'

export type DocumentReadStatus = 'ok' | 'missing' | 'invalid' | 'unavailable'
export type DocumentWriteReason =
  | 'quota'
  | 'unavailable'
  | 'error'
  | 'conflict'
  | 'reset'

export interface DocumentReadResult<T> {
  status: DocumentReadStatus
  data: T | null
  updatedAt?: number
  revision?: number
  generation?: number
}

export interface DocumentWriteResult<T = unknown> {
  ok: boolean
  reason?: DocumentWriteReason
  data?: T
  updatedAt?: number
  revision?: number
  generation?: number
}

export interface DocumentClearResult {
  ok: boolean
  reason?: DocumentWriteReason
}

interface DocumentEnvelope {
  schemaVersion: 1
  revision: number
  updatedAt: number
  data: unknown
}

export interface DocumentWriteOptions<T> {
  /** 只允许在指定修订号上写入；冲突时交给 merge 合并。 */
  expectedRevision?: number
  /** 当前标签页最后一次成功应用的数据，用于三方合并。 */
  base?: unknown
  merge?: (current: unknown, incoming: T, base: unknown) => T
}

const GENERATION_KEY = 'meta:reset-generation'
const DOCUMENT_NAMES: DocumentName[] = ['board', 'tools', 'bing']
const store = createStore('flyleaf-documents', 'documents')
const writeQueues = new Map<DocumentName, Promise<unknown>>()
const knownRevisions = new Map<DocumentName, number>()

let channel: BroadcastChannel | null | undefined
let knownGeneration: number | null = null
let resetting = false
let resetEpoch = 0
let lastResetNoticeGeneration = 0

function documentStoreQueue(name: DocumentName) {
  return writeQueues.get(name) ?? Promise.resolve()
}

function enqueueDocumentWrite<T>(
  name: DocumentName,
  operation: () => Promise<T>,
): Promise<T> {
  const queued = documentStoreQueue(name)
    .catch(() => undefined)
    .then(operation)
  writeQueues.set(name, queued.catch(() => undefined))
  return queued
}

function writeFailureReason(error: unknown): DocumentWriteReason {
  if (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  ) {
    return 'quota'
  }
  if (
    error instanceof Error &&
    /indexeddb|database|not supported|security/i.test(`${error.name} ${error.message}`)
  ) {
    return 'unavailable'
  }
  return 'error'
}

function normalizeCounter(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.round(value)
    : 0
}

function parseEnvelope(value: unknown): DocumentEnvelope | null {
  if (!value || typeof value !== 'object') return null
  const envelope = value as Partial<DocumentEnvelope>
  if (envelope.schemaVersion !== 1) return null
  return {
    schemaVersion: 1,
    revision: normalizeCounter(envelope.revision),
    updatedAt: normalizeCounter(envelope.updatedAt),
    data: envelope.data,
  }
}

function documentChannel() {
  if (channel !== undefined) return channel
  try {
    channel =
      typeof BroadcastChannel === 'undefined'
        ? null
        : new BroadcastChannel('flyleaf-documents')
  } catch {
    channel = null
  }
  return channel
}

export function getKnownDocumentGeneration(): number {
  return knownGeneration ?? 0
}

export async function readDocument<T>(
  name: DocumentName,
  schema: ZodType<T>,
): Promise<DocumentReadResult<T>> {
  try {
    await documentStoreQueue(name)
    const record = await store('readonly', async (objectStore) => {
      const generationRequest = objectStore.get(GENERATION_KEY)
      const documentRequest = objectStore.get(name)
      await promisifyRequest(objectStore.transaction)
      return {
        generation: generationRequest.result,
        document: documentRequest.result,
      }
    })
    const generation = normalizeCounter(record.generation)
    if (
      knownGeneration !== null &&
      generation > knownGeneration
    ) {
      resetEpoch += 1
    }
    knownGeneration = generation
    if (record.document === undefined) {
      knownRevisions.set(name, 0)
      return { status: 'missing', data: null, revision: 0, generation }
    }
    const envelope = parseEnvelope(record.document)
    if (!envelope) {
      knownRevisions.set(name, 0)
      return { status: 'invalid', data: null, revision: 0, generation }
    }
    knownRevisions.set(name, envelope.revision)
    const parsed = schema.safeParse(envelope.data)
    if (!parsed.success) {
      return {
        status: 'invalid',
        data: null,
        revision: envelope.revision,
        generation,
      }
    }
    return {
      status: 'ok',
      data: parsed.data,
      updatedAt: envelope.updatedAt,
      revision: envelope.revision,
      generation,
    }
  } catch {
    return {
      status: 'unavailable',
      data: null,
      ...(knownGeneration === null ? {} : { generation: knownGeneration }),
    }
  }
}

export function writeDocument<T = unknown>(
  name: DocumentName,
  data: T,
  options: DocumentWriteOptions<T> = {},
): Promise<DocumentWriteResult<T>> {
  const scheduledGeneration = knownGeneration ?? 0
  const scheduledEpoch = resetEpoch
  return enqueueDocumentWrite(name, async (): Promise<DocumentWriteResult<T>> => {
    if (resetting || scheduledEpoch !== resetEpoch) {
      return {
        ok: false,
        reason: 'reset',
        generation: knownGeneration ?? 0,
      }
    }
    const requestedRevision = options.expectedRevision
    let observedGeneration = scheduledGeneration ?? undefined
    try {
      const result = await store(
        'readwrite',
        (objectStore) =>
          new Promise<DocumentWriteResult<T>>((resolve, reject) => {
            const generationRequest = objectStore.get(GENERATION_KEY)
            generationRequest.onerror = () => reject(generationRequest.error)
            generationRequest.onsuccess = () => {
              const actualGeneration = normalizeCounter(generationRequest.result)
              observedGeneration = actualGeneration
              if (
                actualGeneration !== scheduledGeneration
              ) {
                resetEpoch += 1
                knownGeneration = actualGeneration
                resolve({
                  ok: false,
                  reason: 'reset',
                  generation: actualGeneration,
                })
                return
              }
              knownGeneration = actualGeneration

              const documentRequest = objectStore.get(name)
              documentRequest.onerror = () => reject(documentRequest.error)
              documentRequest.onsuccess = () => {
                const current = parseEnvelope(documentRequest.result)
                const currentRevision = current?.revision ?? 0
                const expectedRevision =
                  requestedRevision ?? knownRevisions.get(name)
                let nextData = data

                if (
                  expectedRevision !== undefined &&
                  expectedRevision !== currentRevision
                ) {
                  if (!options.merge) {
                    knownRevisions.set(name, currentRevision)
                    resolve({
                      ok: false,
                      reason: 'conflict',
                      revision: currentRevision,
                      generation: actualGeneration,
                    })
                    return
                  }
                  try {
                    nextData = options.merge(
                      current?.data,
                      data,
                      options.base,
                    )
                  } catch (error) {
                    reject(error)
                    return
                  }
                }

                const envelope: DocumentEnvelope = {
                  schemaVersion: 1,
                  revision: currentRevision + 1,
                  updatedAt: Date.now(),
                  data: nextData,
                }
                objectStore.put(envelope, name)
                promisifyRequest(objectStore.transaction).then(
                  () => {
                    knownRevisions.set(name, envelope.revision)
                    documentChannel()?.postMessage({
                      type: 'document-change',
                      name,
                    })
                    resolve({
                      ok: true,
                      data: nextData,
                      updatedAt: envelope.updatedAt,
                      revision: envelope.revision,
                      generation: actualGeneration,
                    })
                  },
                  reject,
                )
              }
            }
          }),
      )
      return result
    } catch (error) {
      return {
        ok: false,
        reason: writeFailureReason(error),
        ...(observedGeneration === undefined
          ? {}
          : { generation: observedGeneration }),
      }
    }
  })
}

export async function deleteDocument(name: DocumentName) {
  await enqueueDocumentWrite(name, async () => {
    if (resetting) return
    try {
      await store('readwrite', (objectStore) => {
        objectStore.delete(name)
        return promisifyRequest(objectStore.transaction)
      })
      knownRevisions.set(name, 0)
      documentChannel()?.postMessage({ type: 'document-change', name })
    } catch {
      // IndexedDB is optional; local fallbacks remain authoritative.
    }
  })
}

export async function clearDocuments(): Promise<DocumentClearResult> {
  resetEpoch += 1
  resetting = true
  try {
    await Promise.all(
      [...writeQueues.values()].map((task) => task.catch(() => undefined)),
    )
    const nextGeneration = await store(
      'readwrite',
      (objectStore) =>
        new Promise<number>((resolve, reject) => {
          const generationRequest = objectStore.get(GENERATION_KEY)
          generationRequest.onerror = () => reject(generationRequest.error)
          generationRequest.onsuccess = () => {
            const next = normalizeCounter(generationRequest.result) + 1
            objectStore.clear()
            objectStore.put(next, GENERATION_KEY)
            promisifyRequest(objectStore.transaction).then(
              () => resolve(next),
              reject,
            )
          }
        }),
    )
    knownGeneration = nextGeneration
    DOCUMENT_NAMES.forEach((name) => knownRevisions.set(name, 0))
    const activeChannel = documentChannel()
    activeChannel?.postMessage({
      type: 'documents-reset',
      generation: nextGeneration,
    })
    return { ok: true }
  } catch (error) {
    // IndexedDB may be unavailable in private mode.
    return { ok: false, reason: writeFailureReason(error) }
  } finally {
    resetting = false
  }
}

export function subscribeDocumentChanges(
  listener: (name: DocumentName) => void,
  onReset?: () => void,
) {
  const activeChannel = documentChannel()
  if (!activeChannel) return () => undefined
  const onMessage = (event: MessageEvent<unknown>) => {
    const payload = event.data as { type?: unknown; name?: unknown } | null
    if (payload?.type === 'documents-reset') {
      const generation = normalizeCounter(
        (payload as { generation?: unknown }).generation,
      )
      if (generation > 0 && generation > lastResetNoticeGeneration) {
        lastResetNoticeGeneration = generation
        if (generation > (knownGeneration ?? 0)) resetEpoch += 1
        knownGeneration = generation
        DOCUMENT_NAMES.forEach((name) => knownRevisions.set(name, 0))
        onReset?.()
      }
      return
    }
    if (payload?.type !== 'document-change') return
    if (payload.name !== 'board' && payload.name !== 'tools' && payload.name !== 'bing') {
      return
    }
    listener(payload.name)
  }
  activeChannel.addEventListener('message', onMessage)
  return () => activeChannel.removeEventListener('message', onMessage)
}
