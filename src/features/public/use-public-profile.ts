import { useEffect, useState } from 'react'
import { getPublicProfile } from '@/lib/api/cloud'
import {
  localizedErrorMessage,
  translateCurrent,
  useDocumentMetadata,
  useI18n,
} from '@/lib/i18n'
import type { PublicProfile } from '@/types'

export function usePublicProfile(slug: string) {
  const { t } = useI18n()
  const [data, setData] = useState<PublicProfile | null>(null)
  const [error, setError] = useState<string | null>(null)
  useDocumentMetadata(
    data ? t('public.metaTitle', { name: data.displayName }) : undefined,
    data ? t('public.metaDescription', { name: data.displayName }) : undefined,
  )

  useEffect(() => {
    let cancelled = false
    getPublicProfile(slug)
      .then((profile) => {
        if (cancelled) return
        setData(profile)
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setError(localizedErrorMessage(reason, translateCurrent('public.loadFailed')))
      })

    return () => {
      cancelled = true
    }
  }, [slug])

  return { data, error }
}
