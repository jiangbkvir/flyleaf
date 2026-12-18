import { useEffect, useState, type ReactNode } from 'react'
import { CloudSun } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Metric({
  icon,
  label,
  value,
  valueClassName,
  dense = false,
}: {
  icon: ReactNode
  label: string
  value: string
  valueClassName?: string
  dense?: boolean
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 items-center gap-1.5 rounded-lg bg-tile/40 px-2',
        dense ? 'py-1' : 'py-1.5',
      )}
    >
      <span className="shrink-0 text-fg-subtle">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[9px] leading-tight text-fg-subtle">{label}</span>
        <span
          className={cn(
            'block truncate text-[11px] font-medium leading-tight text-fg-muted',
            valueClassName,
          )}
        >
          {value}
        </span>
      </span>
    </div>
  )
}

export function WeatherSkeleton({ tiny }: { tiny: boolean }) {
  return (
    <div className="flex h-full min-h-0 animate-pulse flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="h-5 w-24 rounded-full bg-tile" />
        <span className="h-4 w-12 rounded bg-tile/70" />
      </div>
      <div
        className={cn(
          'flex items-center gap-3 rounded-2xl bg-tile/70',
          tiny ? 'px-2.5 py-2' : 'px-3 py-3',
        )}
      >
        <span className={cn('rounded-full bg-tile', tiny ? 'size-8' : 'size-12')} />
        <span className="min-w-0 flex-1 space-y-2">
          <span className="block h-6 w-20 rounded bg-tile" />
          <span className="block h-2 w-14 rounded bg-tile/70" />
        </span>
      </div>
      {tiny ? null : (
        <div className="grid grid-cols-2 gap-1.5">
          <span className="h-11 rounded-lg bg-tile/60" />
          <span className="h-11 rounded-lg bg-tile/60" />
        </div>
      )}
    </div>
  )
}

export function WeatherIcon({ src, className }: { src?: string; className: string }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (!src || failed) {
    return <CloudSun className={className} strokeWidth={1.4} />
  }

  return (
    <img
      src={src}
      alt=""
      className={cn('object-contain', className)}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  )
}
