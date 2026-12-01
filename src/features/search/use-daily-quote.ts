import { useEffect, useState } from 'react'

const QUOTE_API = 'https://60s.jiangbkvir.workers.dev/v2/hitokoto?encoding=text'
const CACHE_KEY = 'flyleaf:daily-quote'
const CACHE_TTL_MS = 6 * 60 * 60 * 1000

interface QuoteCache {
  text: string
  expiresAt: number
}

function readCache(): QuoteCache | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const cached = JSON.parse(raw) as QuoteCache
    if (typeof cached?.text !== 'string' || typeof cached?.expiresAt !== 'number') return null
    return cached
  } catch {
    return null
  }
}

export function useDailyQuote(): string | null {
  const [quote, setQuote] = useState<string | null>(() => {
    const cached = readCache()
    if (cached && cached.expiresAt > Date.now()) return cached.text
    return null
  })

  useEffect(() => {
    let cancelled = false
    const cached = readCache()
    if (cached && cached.expiresAt > Date.now()) {
      setQuote(cached.text)
      return
    }

    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 8000)

    fetch(QUOTE_API, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return
        const text = (await response.text()).trim()
        if (!text || cancelled) return
        try {
          localStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ text, expiresAt: Date.now() + CACHE_TTL_MS }),
          )
        } catch {
          // 忽略存储失败，只影响占位符缓存
        }
        setQuote(text)
      })
      .catch(() => {
        // 网络失败时保留默认占位符
      })
      .finally(() => window.clearTimeout(timeout))

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [])

  return quote
}
