import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearCloudMediaCache } from '@/lib/storage/media-store'
import { useAccountMediaCacheLifecycle } from '@/store/account/media-cache-lifecycle'

vi.mock('@/lib/storage/media-store', () => ({
  clearCloudMediaCache: vi.fn(async () => undefined),
}))

describe('账户媒体缓存生命周期', () => {
  type Props = { accountId: string | undefined }

  beforeEach(() => {
    vi.mocked(clearCloudMediaCache).mockClear()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('首次登录和同一账户资料变化不清除缓存', () => {
    const { rerender } = renderHook(
      ({ accountId }: Props) => useAccountMediaCacheLifecycle(accountId),
      { initialProps: { accountId: undefined as string | undefined } },
    )
    rerender({ accountId: 'alice' })
    rerender({ accountId: 'alice' })

    expect(clearCloudMediaCache).not.toHaveBeenCalled()
  })

  it('切换账户时清理前一个账户的私有媒体缓存', () => {
    const { rerender } = renderHook(
      ({ accountId }: Props) => useAccountMediaCacheLifecycle(accountId),
      { initialProps: { accountId: 'alice' as string | undefined } },
    )
    rerender({ accountId: 'bob' })

    expect(clearCloudMediaCache).toHaveBeenCalledExactlyOnceWith('alice')
  })

  it('退出登录时清理当前账户，但不删除其他账户或本地媒体', () => {
    const { rerender } = renderHook(
      ({ accountId }: Props) => useAccountMediaCacheLifecycle(accountId),
      { initialProps: { accountId: 'alice' as string | undefined } },
    )
    rerender({ accountId: undefined })
    rerender({ accountId: undefined })

    expect(clearCloudMediaCache).toHaveBeenCalledExactlyOnceWith('alice')
  })
})
