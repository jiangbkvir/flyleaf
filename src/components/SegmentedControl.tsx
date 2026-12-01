import { cn } from '@/lib/utils'

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  className,
}: {
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <div className={cn('glass-tile inline-flex w-full items-center gap-1 rounded-full p-1', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'flex-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-[background-color,color,box-shadow,transform] duration-300 active:scale-[0.97]',
            value === option.value
              ? 'bg-[var(--panel)] text-fg shadow-sm'
              : 'text-fg-muted hover:text-fg',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
