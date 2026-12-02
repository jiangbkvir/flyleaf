import { cn } from '@/lib/utils'

export function CardTabs<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T
  options: Array<{ value: T; label: string; hint?: string }>
  onChange: (value: T) => void
  label: string
  className?: string
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        'no-scrollbar glass-tile inline-flex max-w-full shrink-0 items-center gap-0.5 overflow-x-auto rounded-full p-0.5',
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-medium leading-4 transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.97]',
              active
                ? 'bg-accent text-accent-fg shadow-sm'
                : 'text-fg-muted hover:text-fg',
            )}
          >
            {option.label}
            {option.hint ? (
              <span className="ml-1 tabular-nums opacity-60">{option.hint}</span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
