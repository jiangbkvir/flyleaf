import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

const indexedDb = vi.hoisted(() => ({
  data: new Map<string, unknown>(),
  setStarted: 0,
  setFinished: 0,
  failGet: false,
  failSet: false,
  failClear: false,
  clearedStores: [] as string[],
  setGate: null as Promise<void> | null,
}))

vi.mock('idb-keyval', () => {
  interface FakeTransaction {
    error?: unknown
    pending: number
    completed: boolean
    oncomplete: (() => void) | null
    onsuccess: (() => void) | null
    onerror: (() => void) | null
    onabort: (() => void) | null
    promise: Promise<undefined>
  }

  function createTransaction() {
    let resolvePromise!: (value: undefined) => void
    let rejectPromise!: (reason?: unknown) => void
    const promise = new Promise<undefined>((resolve, reject) => {
      resolvePromise = resolve
      rejectPromise = reject
    })
    promise.catch(() => undefined)
    const transaction: FakeTransaction = {
      pending: 0,
      completed: false,
      oncomplete: null,
      onsuccess: null,
      onerror: null,
      onabort: null,
      promise,
    }
    Object.assign(transaction, {
      resolvePromise,
      rejectPromise,
    })
    return transaction as FakeTransaction & {
      resolvePromise: (value: undefined) => void
      rejectPromise: (reason?: unknown) => void
    }
  }

  type InternalTransaction = ReturnType<typeof createTransaction>

  function completeIfIdle(transaction: InternalTransaction) {
    if (
      transaction.pending !== 0 ||
      transaction.completed ||
      transaction.error !== undefined
    ) {
      return
    }
    transaction.completed = true
    queueMicrotask(() => {
      transaction.oncomplete?.()
      transaction.onsuccess?.()
      transaction.resolvePromise(undefined)
    })
  }

  function failTransaction(transaction: InternalTransaction, error: unknown) {
    if (transaction.error !== undefined) return
    transaction.error = error
    queueMicrotask(() => {
      transaction.onerror?.()
      transaction.onabort?.()
      transaction.rejectPromise(error)
    })
  }

  function operation<T>(
    transaction: InternalTransaction,
    executor: () => Promise<T> | T,
  ) {
    transaction.pending += 1
    const request = {
      result: undefined as T | undefined,
      error: undefined as unknown,
      onsuccess: null as (() => void) | null,
      onerror: null as (() => void) | null,
      oncomplete: null as (() => void) | null,
      onabort: null as (() => void) | null,
    }
    const promise = new Promise<T | undefined>((resolve, reject) => {
      queueMicrotask(async () => {
        if (transaction.error !== undefined) {
          reject(transaction.error)
          transaction.pending -= 1
          return
        }
        try {
          const value = await executor()
          request.result = value
          request.onsuccess?.()
          resolve(value)
        } catch (error) {
          request.error = error
          request.onerror?.()
          failTransaction(transaction, error)
          reject(error)
        } finally {
          transaction.pending -= 1
          completeIfIdle(transaction)
        }
      })
    })
    promise.catch(() => undefined)
    return request
  }

  function fakeStore(storePath: string) {
    return (
      _mode: IDBTransactionMode,
      callback: (store: unknown) => unknown,
    ) => {
      const transaction = createTransaction()
      const objectStore = {
        transaction,
        get(key: string) {
          return operation(transaction, () => {
            if (indexedDb.failGet) {
              throw new Error('IndexedDB read failed')
            }
            return indexedDb.data.get(key)
          })
        },
        put(value: unknown, key: string) {
          return operation(transaction, async () => {
            indexedDb.setStarted += 1
            if (indexedDb.setGate) await indexedDb.setGate
            if (indexedDb.failSet) {
              throw new Error('IndexedDB write failed')
            }
            indexedDb.data.set(key, value)
            indexedDb.setFinished += 1
            return key
          })
        },
        delete(key: string) {
          return operation(transaction, () => {
            indexedDb.data.delete(key)
          })
        },
        clear() {
          return operation(transaction, () => {
            indexedDb.clearedStores.push(storePath)
            if (indexedDb.failClear) {
              throw new Error('IndexedDB clear failed')
            }
            indexedDb.data.clear()
          })
        },
      }
      return Promise.resolve().then(() => callback(objectStore))
    }
  }

  return {
    createStore: (database: string, objectStore: string) =>
      fakeStore(`${database}/${objectStore}`),
    promisifyRequest: (request: { promise: Promise<unknown> }) =>
      request.promise,
  }
})

class FakeBroadcastChannel {
  static instances: FakeBroadcastChannel[] = []
  readonly name: string

  private readonly listeners = new Set<
    EventListenerOrEventListenerObject
  >()

  constructor(name: string) {
    this.name = name
    FakeBroadcastChannel.instances.push(this)
  }

  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
  ) {
    if (type === 'message') this.listeners.add(listener)
  }

  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
  ) {
    if (type === 'message') this.listeners.delete(listener)
  }

  postMessage(data: unknown) {
    const event = new MessageEvent('message', { data })
    this.listeners.forEach((listener) => {
      if (typeof listener === 'function') {
        listener(event)
      } else {
        listener.handleEvent(event)
      }
    })
  }
}

async function loadDocumentStore() {
  return import('@/lib/storage/document-store')
}

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

function seedDocument(
  name: string,
  data: unknown,
  options: { revision?: number; updatedAt?: number } = {},
) {
  indexedDb.data.set(name, {
    schemaVersion: 1,
    revision: options.revision ?? 0,
    updatedAt: options.updatedAt ?? 1_700_000_000_000,
    data,
  })
}

const schema = z.object({ value: z.string() })

beforeEach(() => {
  vi.resetModules()
  indexedDb.data.clear()
  indexedDb.setStarted = 0
  indexedDb.setFinished = 0
  indexedDb.failGet = false
  indexedDb.failSet = false
  indexedDb.failClear = false
  indexedDb.clearedStores = []
  indexedDb.setGate = null
  FakeBroadcastChannel.instances = []
  vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel)
})

afterEach(() => {
  indexedDb.setGate = null
  vi.unstubAllGlobals()
})

describe('IndexedDB 文档存储', () => {
  it('文档不存在时返回 missing 和当前重置代际', async () => {
    const { readDocument } = await loadDocumentStore()
    indexedDb.data.set('meta:reset-generation', 2)

    await expect(readDocument('board', schema)).resolves.toEqual({
      status: 'missing',
      data: null,
      revision: 0,
      generation: 2,
    })
  })

  it('校验通过时返回 ok、修订号与文档数据', async () => {
    const { readDocument } = await loadDocumentStore()
    seedDocument(
      'board',
      { value: '已保存' },
      { revision: 4, updatedAt: 1_700_000_000_000 },
    )
    indexedDb.data.set('meta:reset-generation', 3)

    await expect(readDocument('board', schema)).resolves.toEqual({
      status: 'ok',
      data: { value: '已保存' },
      updatedAt: 1_700_000_000_000,
      revision: 4,
      generation: 3,
    })
  })

  it('信封版本或业务数据非法时返回 invalid', async () => {
    const { readDocument } = await loadDocumentStore()
    indexedDb.data.set('board', {
      schemaVersion: 2,
      revision: 1,
      updatedAt: 1_700_000_000_000,
      data: { value: '旧版本' },
    })

    await expect(readDocument('board', schema)).resolves.toEqual({
      status: 'invalid',
      data: null,
      revision: 0,
      generation: 0,
    })

    indexedDb.data.set('board', {
      schemaVersion: 1,
      revision: 5,
      updatedAt: 1_700_000_000_000,
      data: { value: 1 },
    })

    await expect(readDocument('board', schema)).resolves.toEqual({
      status: 'invalid',
      data: null,
      revision: 5,
      generation: 0,
    })
  })

  it('IndexedDB 读取异常时返回 unavailable', async () => {
    const { readDocument } = await loadDocumentStore()
    indexedDb.failGet = true

    await expect(readDocument('tools', schema)).resolves.toEqual({
      status: 'unavailable',
      data: null,
    })
  })

  it('同一文档的并发写入串行执行并保留最后一次数据', async () => {
    const { writeDocument } = await loadDocumentStore()
    const gate = deferred()
    indexedDb.setGate = gate.promise

    const first = writeDocument('board', { version: 1 })
    await vi.waitFor(() => expect(indexedDb.setStarted).toBe(1))
    const second = writeDocument('board', { version: 2 })
    await Promise.resolve()

    expect(indexedDb.setStarted).toBe(1)
    gate.resolve()
    await expect(first).resolves.toMatchObject({
      ok: true,
      data: { version: 1 },
      revision: 1,
    })
    await vi.waitFor(() => expect(indexedDb.setStarted).toBe(2))
    await expect(second).resolves.toMatchObject({
      ok: true,
      data: { version: 2 },
      revision: 2,
    })

    expect(indexedDb.setFinished).toBe(2)
    expect(indexedDb.data.get('board')).toMatchObject({
      schemaVersion: 1,
      revision: 2,
      data: { version: 2 },
    })
  })

  it('修订号冲突且没有合并函数时返回 conflict 并保留现有数据', async () => {
    const { readDocument, writeDocument } = await loadDocumentStore()
    seedDocument('board', { value: '索引库' }, { revision: 3 })

    await expect(
      writeDocument('board', { value: '本地' }, { expectedRevision: 2 }),
    ).resolves.toEqual({
      ok: false,
      reason: 'conflict',
      revision: 3,
      generation: 0,
    })
    await expect(readDocument('board', schema)).resolves.toMatchObject({
      status: 'ok',
      data: { value: '索引库' },
      revision: 3,
    })
  })

  it('修订号冲突时使用三方合并并递增修订号', async () => {
    const { writeDocument } = await loadDocumentStore()
    seedDocument('board', { value: '索引库' }, { revision: 3 })

    await expect(
      writeDocument(
        'board',
        { value: '本地' },
        {
          expectedRevision: 2,
          base: { value: '基准' },
          merge: (current, incoming, base) => ({
            value: `${(current as { value: string }).value}+${
              incoming.value
            }+${(base as { value: string }).value}`,
          }),
        },
      ),
    ).resolves.toMatchObject({
      ok: true,
      data: { value: '索引库+本地+基准' },
      revision: 4,
      generation: 0,
    })
    expect(indexedDb.data.get('board')).toMatchObject({
      revision: 4,
      data: { value: '索引库+本地+基准' },
    })
  })

  it('调用后发生跨标签页重置时，排队中的旧写入返回 reset', async () => {
    const { subscribeDocumentChanges, writeDocument } =
      await loadDocumentStore()
    subscribeDocumentChanges(() => undefined)
    const gate = deferred()
    indexedDb.setGate = gate.promise

    const first = writeDocument('board', { version: 1 })
    await vi.waitFor(() => expect(indexedDb.setStarted).toBe(1))
    const second = writeDocument('board', { version: 2 })

    FakeBroadcastChannel.instances[0].postMessage({
      type: 'documents-reset',
      generation: 1,
    })

    gate.resolve()
    await expect(first).resolves.toMatchObject({ ok: true })
    await expect(second).resolves.toMatchObject({
      ok: false,
      reason: 'reset',
    })
    expect(indexedDb.data.get('board')).toMatchObject({
      data: { version: 1 },
    })
  })

  it('尚未读取过代际时，已有重置代际会拒绝旧写入', async () => {
    const { writeDocument } = await loadDocumentStore()
    indexedDb.data.set('meta:reset-generation', 2)

    await expect(writeDocument('board', { version: 1 })).resolves.toEqual({
      ok: false,
      reason: 'reset',
      generation: 2,
    })
    expect(indexedDb.data.has('board')).toBe(false)
  })

  it('写入异常时返回失败结果而不是向调用方抛错', async () => {
    const { writeDocument } = await loadDocumentStore()
    indexedDb.failSet = true

    await expect(writeDocument('bing', { items: [] })).resolves.toEqual({
      ok: false,
      reason: 'unavailable',
      generation: 0,
    })
  })

  it('清理文档时清空对象仓库、提升代际并广播数据重置', async () => {
    const { clearDocuments, subscribeDocumentChanges } =
      await loadDocumentStore()
    seedDocument('board', { value: '旧数据' })
    seedDocument('tools', { value: '旧数据' })
    indexedDb.data.set('meta:reset-generation', 2)
    const listener = vi.fn()
    const onReset = vi.fn()
    const unsubscribe = subscribeDocumentChanges(listener, onReset)

    await expect(clearDocuments()).resolves.toEqual({ ok: true })

    expect(indexedDb.clearedStores).toEqual(['flyleaf-documents/documents'])
    expect(indexedDb.data.has('board')).toBe(false)
    expect(indexedDb.data.has('tools')).toBe(false)
    expect(indexedDb.data.get('meta:reset-generation')).toBe(3)
    expect(listener).not.toHaveBeenCalled()
    expect(onReset).toHaveBeenCalledTimes(1)
    unsubscribe()
  })

  it('清理异常时返回失败原因', async () => {
    const { clearDocuments } = await loadDocumentStore()
    indexedDb.failClear = true

    await expect(clearDocuments()).resolves.toEqual({
      ok: false,
      reason: 'unavailable',
    })
  })

  it('清理后的新代际写入可以正常提交', async () => {
    const { clearDocuments, writeDocument } = await loadDocumentStore()
    await clearDocuments()

    await expect(writeDocument('board', { value: '新数据' })).resolves.toMatchObject({
      ok: true,
      data: { value: '新数据' },
      generation: 1,
      revision: 1,
    })
  })

  it('只向订阅者转发合法文档变更，取消订阅后不再接收', async () => {
    const { subscribeDocumentChanges } = await loadDocumentStore()
    const listener = vi.fn()
    const unsubscribe = subscribeDocumentChanges(listener)
    const channel = FakeBroadcastChannel.instances[0]

    channel.postMessage({ type: 'document-change', name: 'board' })
    channel.postMessage({ type: 'document-change', name: 'tools' })
    channel.postMessage({ type: 'document-change', name: 'bing' })
    channel.postMessage({ type: 'document-change', name: 'unknown' })
    channel.postMessage({ type: 'other', name: 'board' })

    expect(listener.mock.calls.map(([name]) => name)).toEqual([
      'board',
      'tools',
      'bing',
    ])

    unsubscribe()
    channel.postMessage({ type: 'document-change', name: 'board' })
    expect(listener).toHaveBeenCalledTimes(3)
  })
})
