import { useEffect } from 'react'
import { useApp } from '@/store/app-store'
import { useAccount } from '@/store/account-store'
import type { Settings } from '@/types'
import { faviconMediaId, resolveFaviconBlob } from '@/lib/model/favicon/favicon-media'
import { restoreDefaultFavicon, upsertFaviconLink } from '@/lib/platform/favicon'

function settingsForMediaId(mediaId: string): Settings {
  return {
    appearance: { favicon: { mediaId } },
  } as Settings
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('favicon read failed'))
    }
    reader.onerror = () => reject(new Error('favicon read failed'))
    reader.readAsDataURL(blob)
  })
}

export function useFaviconSync() {
  const { settings } = useApp()
  const { user } = useAccount()
  const accountId = user?.id
  const mediaId = faviconMediaId(settings)

  useEffect(() => {
    let cancelled = false
    if (!mediaId) {
      restoreDefaultFavicon()
      return
    }

    resolveFaviconBlob(settingsForMediaId(mediaId), accountId)
      .then(async (blob) => {
        if (!blob) {
          if (!cancelled) restoreDefaultFavicon()
          return
        }
        const dataUrl = await blobToDataUrl(blob)
        if (!cancelled) upsertFaviconLink(dataUrl)
      })
      .catch(() => {
        if (!cancelled) restoreDefaultFavicon()
      })

    return () => {
      cancelled = true
    }
  }, [accountId, mediaId])
}
