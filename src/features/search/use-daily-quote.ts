import { useEffect, useRef, useState } from 'react'

const QUOTE_API = 'https://60s.jiangbkvir.workers.dev/v2/hitokoto?encoding=text'

const TYPE_SPEED_MS = 70
const DELETE_SPEED_MS = 30
const HOLD_AFTER_TYPING_MS = 2200
const HOLD_BEFORE_TYPING_MS = 700

function wait(ms: number): { promise: Promise<void>; clear: () => void } {
  let timer = 0
  const promise = new Promise<void>((resolve) => {
    timer = window.setTimeout(resolve, ms)
  })
  return { promise, clear: () => window.clearTimeout(timer) }
}

export function useDailyQuote(): string | null {
  const [quote, setQuote] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 8000)

    fetch(QUOTE_API, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return
        const text = (await response.text()).trim()
        if (!text || cancelled) return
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

export function useTypewriter(text: string | null): string {
  const [typed, setTyped] = useState('')
  const textRef = useRef(text)
  textRef.current = text

  useEffect(() => {
    let cancelled = false
    const pending: Array<() => void> = []

    async function sleep(ms: number) {
      const { promise, clear } = wait(ms)
      pending.push(clear)
      await promise
    }

    async function run() {
      while (!cancelled) {
        const current = textRef.current ?? ''
        if (!current) {
          setTyped('')
          await sleep(HOLD_BEFORE_TYPING_MS)
          continue
        }

        for (let i = 0; i <= current.length; i += 1) {
          if (cancelled) return
          setTyped(current.slice(0, i))
          await sleep(i === current.length ? HOLD_AFTER_TYPING_MS : TYPE_SPEED_MS)
        }

        for (let i = current.length - 1; i >= 0; i -= 1) {
          if (cancelled) return
          setTyped(current.slice(0, i))
          await sleep(DELETE_SPEED_MS)
        }
      }
    }

    void run()

    return () => {
      cancelled = true
      pending.forEach((clear) => clear())
    }
  }, [])

  return typed
}
