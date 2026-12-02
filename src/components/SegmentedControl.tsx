import { cn } from '@/lib/utils'

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  className,
  size = 'default',
}: {
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (value: T) => void
  className?: string
  size?: 'default' | 'compact'
}) {
  const compact = size === 'compact'

  return (
    <div
      className={cn(
        'glass-tile inline-flex w-full items-center rounded-full',
        compact ? 'gap-0.5 p-0.5' : 'gap-1 p-1',
        className,
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'flex-1 whitespace-nowrap rounded-full font-medium transition-[background-color,color,box-shadow,transform] duration-300 active:scale-[0.97]',
            compact ? 'px-2 py-0.5 text-[10px] leading-4' : 'px-2.5 py-1.5 text-[11px]',
            value === option.value
              ? 'bg-accent text-accent-fg shadow-sm'
              : 'text-fg-muted hover:text-fg',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
