import { useLayoutEffect } from 'react'
import { useI18n } from './provider'

export function useDocumentMetadata(title?: string, description?: string) {
  const { locale } = useI18n()
  useLayoutEffect(() => {
    document.documentElement.lang = locale
    if (!title) return
    document.title = title
    if (!description) return
    let meta = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]',
    )
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      document.head.appendChild(meta)
    }
    meta.content = description
  }, [description, locale, title])
}
