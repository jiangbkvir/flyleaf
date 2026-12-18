import { useEffect, useState } from 'react'
import { useInViewOnce } from '@/lib/ui/use-in-view-once'
import { hashString, hostnameOf, initialsOf, cn } from '@/lib/utils'
import type { LinkItem } from '@/types'

const AVATAR_COLORS = [
  ['#5db31f', '#2f6b12'],
  ['#f59e0b', '#b45309'],
  ['#3b82f6', '#1d4ed8'],
  ['#ec4899', '#be185d'],
  ['#8b5cf6', '#6d28d9'],
  ['#14b8a6', '#0f766e'],
  ['#ef4444', '#b91c1c'],
  ['#0ea5e9', '#0369a1'],
]

type IconStatus = 'idle' | 'loaded' | 'failed'

const iconStatusCache = new Map<string, IconStatus>()

export function LinkIcon({ link, size = 'md' }: { link: LinkItem; size?: 'sm' | 'md' }) {
  const host = hostnameOf(link.url)
  const source = link.icon?.trim() || (host ? `https://icon.horse/icon/${host}` : '')
  const { ref, inView } = useInViewOnce<HTMLSpanElement>()
  const [status, setStatus] = useState<IconStatus>('idle')
  const palette = AVATAR_COLORS[hashString(link.title) % AVATAR_COLORS.length]

  useEffect(() => {
    setStatus(source ? (iconStatusCache.get(source) ?? 'idle') : 'idle')
  }, [source])

  const loadImage = inView && Boolean(source) && status !== 'failed'
  const loaded = status === 'loaded'

  return (
    <span
      ref={ref}
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-[10px] font-semibold text-white shadow-sm',
        size === 'sm' ? 'size-7 text-[10px]' : 'size-8 text-[11px]',
      )}
      style={{ backgroundImage: `linear-gradient(135deg, ${palette[0]}, ${palette[1]})` }}
    >
      <span aria-hidden="true">{initialsOf(link.title)}</span>
      {loadImage ? (
        <>
          <span
            aria-hidden="true"
            className={cn(
              'absolute inset-0 bg-white/75 transition-opacity duration-200',
              loaded ? 'opacity-100' : 'opacity-0',
            )}
          />
          <img
            src={source}
            alt=""
            className={cn(
              'relative transition-opacity duration-200',
              size === 'sm' ? 'size-4' : 'size-5',
              loaded ? 'opacity-100' : 'opacity-0',
            )}
            referrerPolicy="no-referrer"
            onLoad={() => {
              iconStatusCache.set(source, 'loaded')
              setStatus('loaded')
            }}
            onError={() => {
              iconStatusCache.set(source, 'failed')
              setStatus('failed')
            }}
          />
        </>
      ) : null}
    </span>
  )
}
