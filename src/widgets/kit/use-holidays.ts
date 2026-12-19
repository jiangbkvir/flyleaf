import { useCallback, useEffect, useState } from 'react'
import type { MessageTranslator } from '@/lib/i18n'
import {
  fetchHolidayYears,
  holidayYears,
  readHolidayCache,
  writeHolidayCache,
  type HolidayYearData,
} from '@/lib/model/widgets/holiday'

interface HolidayState {
  years: HolidayYearData[]
  loading: boolean
  error: boolean
}

export function useHolidayCalendar(translate: MessageTranslator) {
  const [state, setState] = useState<HolidayState>(() => {
    const years = readHolidayCache()
    return { years, loading: years.length === 0, error: false }
  })

  const load = useCallback((force = false) => {
    if (!force) {
      const cached = readHolidayCache()
      if (cached.length > 0) {
        setState({ years: cached, loading: false, error: false })
        return undefined
      }
    }

    let cancelled = false
    setState((current) => ({ ...current, loading: true, error: false }))
    fetchHolidayYears(holidayYears(), fetch, undefined, translate)
      .then((result) => {
        if (cancelled) return
        writeHolidayCache(result.years)
        setState({ years: result.years, loading: false, error: false })
      })
      .catch(() => {
        if (cancelled) return
        const stale = readHolidayCache({ maxAgeMs: Number.POSITIVE_INFINITY })
        setState(
          stale.length > 0
            ? { years: stale, loading: false, error: false }
            : { years: [], loading: false, error: true },
        )
      })
    return () => {
      cancelled = true
    }
  }, [translate])

  useEffect(() => load(), [load])

  const retry = useCallback(() => {
    load(true)
  }, [load])

  return { ...state, retry }
}
