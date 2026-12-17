import { useEffect, useRef } from 'react'
import { clearCloudMediaCache } from '@/lib/storage/media-store'

export function useAccountMediaCacheLifecycle(accountId?: string) {
  const previousAccountIdRef = useRef<string | null>(null)

  useEffect(() => {
    const previousAccountId = previousAccountIdRef.current
    const nextAccountId = accountId ?? null
    if (previousAccountId && previousAccountId !== nextAccountId) {
      void clearCloudMediaCache(previousAccountId).catch(() => undefined)
    }
    previousAccountIdRef.current = nextAccountId
  }, [accountId])
}
