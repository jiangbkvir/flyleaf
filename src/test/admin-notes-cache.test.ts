import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AdminNote, AdminNotesSnapshot } from '@/types'

const cacheState = vi.hoisted(() => ({
  data: new Map<string, unknown>(),
  failGet: false,
  failSet: false,
  failDelete: false,
  setStarted: 0,
  setFinished: 0,
  setGate: null as Promise<void> | null,
}))

vi.mock('idb-keyval', () => ({
  createStore: () => 'admin-notes',
  get: async (key: string) => {
    if (cacheState.failGet) throw new Error('read failed')
    return cacheState.data.get(key)
  },
  set: async (key: string, value: unknown) => {
    cacheState.setStarted += 1
    if (cacheState.setGate) await cacheState.setGate
    if (cacheState.failSet) throw new Error('write failed')
    cacheState.data.set(key, value)
    cacheState.setFinished += 1
  },
  del: async (key: string) => {
    if (cacheState.failDelete) throw new Error('delete failed')
    cacheState.data.delete(key)
  },
}))

import {
  clearAdminNotesCache,
  getAdminNotesCache,
  setAdminNotesCache,
} from '@/lib/storage/admin-notes-cache'

const CACHE_KEY = 'public:v1'

function note(id: string): AdminNote {
  return {
    id,
    body: `正文 ${id}`,
    version: 1,
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_000_000,
  }
}

function styledNote(id: string): AdminNote {
  return {
    ...note(id),
    style: {
      color: '#9ad0ff',
      fontSize: 22,
      x: 0.25,
      y: 0.75,
      rotation: -2.5,
    },
  }
}

function snapshot(revision: number, notes = [note('note-1')]): AdminNotesSnapshot {
  return { notes, revision }
}

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

describe('管理员留言缓存', () => {
  beforeEach(() => {
    cacheState.data.clear()
    cacheState.failGet = false
    cacheState.failSet = false
    cacheState.failDelete = false
    cacheState.setStarted = 0
    cacheState.setFinished = 0
    cacheState.setGate = null
  })

  afterEach(async () => {
    cacheState.setGate = null
    await clearAdminNotesCache()
  })

  it('较旧 revision 不会覆盖已经写入的新 revision', async () => {
    await setAdminNotesCache(snapshot(3), 1_000)
    await setAdminNotesCache(snapshot(2, [note('stale')]), 900)

    const cached = await getAdminNotesCache()
    expect(cached?.revision).toBe(3)
    expect(cached?.notes[0]?.id).toBe('note-1')
    expect(cached?.fetchedAt).toBe(1_000)
  })

  it('服务端 revision 回退时允许网络快照覆盖旧缓存', async () => {
    await setAdminNotesCache(snapshot(8), 1_000)
    await setAdminNotesCache(snapshot(2, [note('server')]), 2_000, {
      allowRevisionRollback: true,
    })

    const cached = await getAdminNotesCache()
    expect(cached?.revision).toBe(2)
    expect(cached?.notes[0]?.id).toBe('server')
    expect(cached?.fetchedAt).toBe(2_000)
  })

  it('便利贴样式可以完整往返，旧缓存缺少样式仍可读取', async () => {
    await setAdminNotesCache(
      snapshot(1, [styledNote('styled'), note('legacy')]),
      1_000,
    )

    const cached = await getAdminNotesCache()
    expect(cached?.notes[0]?.style).toEqual({
      color: '#9ad0ff',
      fontSize: 22,
      x: 0.25,
      y: 0.75,
      rotation: -2.5,
    })
    expect(cached?.notes[1]).not.toHaveProperty('style')
  })

  it('并发写入按顺序落盘，最终保留最新 revision', async () => {
    const gate = deferred()
    cacheState.setGate = gate.promise

    const first = setAdminNotesCache(snapshot(1, [note('old')]), 1_000)
    await vi.waitFor(() => expect(cacheState.setStarted).toBe(1))
    const second = setAdminNotesCache(snapshot(2), 2_000)
    await Promise.resolve()

    expect(cacheState.setStarted).toBe(1)
    gate.resolve()
    await Promise.all([first, second])

    const cached = await getAdminNotesCache()
    expect(cacheState.setFinished).toBe(2)
    expect(cached?.revision).toBe(2)
    expect(cached?.fetchedAt).toBe(2_000)
  })

  it('读取缓存失败时静默降级为未命中', async () => {
    cacheState.failGet = true

    await expect(getAdminNotesCache()).resolves.toBeNull()
  })

  it('写入缓存失败时不会向调用方抛出异常', async () => {
    cacheState.failSet = true

    await expect(setAdminNotesCache(snapshot(1))).resolves.toBeUndefined()
    expect(cacheState.data.has(CACHE_KEY)).toBe(false)
  })

  it('非法缓存视为未命中并被清理', async () => {
    cacheState.data.set(CACHE_KEY, {
      schemaVersion: 1,
      notes: [{ id: '', body: 1 }],
      revision: 4,
      fetchedAt: 1_000,
    })

    await expect(getAdminNotesCache()).resolves.toBeNull()
    expect(cacheState.data.has(CACHE_KEY)).toBe(false)
  })

  it('旧缓存中的标题字段会被忽略且正文仍可读取', async () => {
    cacheState.data.set(CACHE_KEY, {
      ...snapshot(1),
      schemaVersion: 1,
      fetchedAt: 1_000,
      notes: [
        {
          id: 'legacy-note',
          title: '旧标题',
          body: '旧正文',
          version: 1,
          createdAt: 1_700_000_000_000,
          updatedAt: 1_700_000_000_000,
        },
      ],
    })

    const cached = await getAdminNotesCache()
    expect(cached?.notes[0]).toEqual({
      id: 'legacy-note',
      body: '旧正文',
      version: 1,
      createdAt: 1_700_000_000_000,
      updatedAt: 1_700_000_000_000,
    })
  })

  it('非法便利贴样式会导致缓存失效并被清理', async () => {
    cacheState.data.set(CACHE_KEY, {
      schemaVersion: 1,
      notes: [
        {
          ...note('bad-style'),
          style: { color: '#9ad0ff', fontSize: 64, x: 2 },
        },
      ],
      revision: 1,
      fetchedAt: 1_000,
    })

    await expect(getAdminNotesCache()).resolves.toBeNull()
    expect(cacheState.data.has(CACHE_KEY)).toBe(false)
  })

  it('清理缓存失败时保持静默', async () => {
    cacheState.data.set(CACHE_KEY, {
      ...snapshot(1),
      schemaVersion: 1,
      fetchedAt: 1_000,
    })
    cacheState.failDelete = true

    await expect(clearAdminNotesCache()).resolves.toBeUndefined()
  })
})
