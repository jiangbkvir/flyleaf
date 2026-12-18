import { useEffect, useState } from 'react'
import { getPublicProfile } from '@/lib/api/cloud'
import type { PublicProfile } from '@/types'

export function usePublicProfile(slug: string) {
  const [data, setData] = useState<PublicProfile | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getPublicProfile(slug)
      .then((profile) => {
        if (cancelled) return
        setData(profile)
        document.title = `${profile.displayName} · 扉页 Flyleaf`
        const description = document.querySelector('meta[name="description"]')
        description?.setAttribute(
          'content',
          `${profile.displayName} 的扉页主页：搜索、书签与每日信息起点。`,
        )
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setError(reason instanceof Error ? reason.message : '主页加载失败')
      })

    return () => {
      cancelled = true
    }
  }, [slug])

  return { data, error }
}
