import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  SYNC_QUIET_WINDOW_MS,
  useSyncQuietWindow,
} from '@/store/account/quiet-window'

describe('同步静默窗口', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('窗口结束后才允许后续同步，并通知等待者', async () => {
    const applyingRef = { current: false }
    const { result } = renderHook(() => useSyncQuietWindow(applyingRef))
    const settled = vi.fn()
    let pending: Promise<void>

    act(() => {
      result.current.begin()
      pending = result.current.waitForSettled().then(settled)
    })

    expect(applyingRef.current).toBe(true)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SYNC_QUIET_WINDOW_MS - 1)
    })
    expect(settled).not.toHaveBeenCalled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
      await pending
    })
    expect(applyingRef.current).toBe(false)
    expect(settled).toHaveBeenCalledTimes(1)
  })

  it('窗口延长时继续等待，重复开始不会重复结算', async () => {
    const applyingRef = { current: false }
    const { result } = renderHook(() => useSyncQuietWindow(applyingRef))
    const settled = vi.fn()
    let pending: Promise<void>

    act(() => {
      result.current.begin()
      pending = result.current.waitForSettled().then(settled)
      result.current.begin()
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SYNC_QUIET_WINDOW_MS - 1)
    })
    expect(settled).not.toHaveBeenCalled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
      await pending
    })
    expect(settled).toHaveBeenCalledTimes(1)
  })
})
