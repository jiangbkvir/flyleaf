import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

export function EngineIcon({
  host,
  name,
  color = '#5d6570',
  className,
}: {
  host?: string
  name: string
  color?: string
  className?: string
}) {
  const sources = host
    ? [`https://icon.horse/icon/${host}`, `https://icons.duckduckgo.com/ip3/${host}.ico`]
    : []
  const [sourceIndex, setSourceIndex] = useState(0)

  useEffect(() => {
    setSourceIndex(0)
  }, [host])

  const source = sources[sourceIndex]

  if (!host || !source) {
    return (
      <span
        className={cn(
          'flex size-6 shrink-0 items-center justify-center rounded-[7px] text-[10px] font-bold text-white',
          className,
        )}
        style={{ backgroundColor: color }}
      >
        {name.slice(0, 1)}
      </span>
    )
  }

  return (
    <img
      src={source}
      alt=""
      className={cn('size-6 shrink-0 rounded-[7px] object-contain', className)}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => {
        if (sourceIndex < sources.length - 1) {
          setSourceIndex((current) => current + 1)
        } else {
          setSourceIndex(sources.length)
        }
      }}
    />
  )
}
