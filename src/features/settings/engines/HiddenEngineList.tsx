import { Eye, EyeOff } from 'lucide-react'
import { EngineIcon } from '@/components/EngineIcon'
import type { SearchEngine } from '@/types'

export function HiddenEngineList({
  engines,
  onRestore,
}: {
  engines: SearchEngine[]
  onRestore: (id: string) => void
}) {
  return (
    <div className="space-y-1">
      {engines.map((engine) => (
        <div
          key={engine.id}
          className="flex items-center gap-2.5 rounded-xl px-1.5 py-1.5 hover:bg-tile"
        >
          <EyeOff className="size-3.5 shrink-0 text-fg-subtle" />
          <EngineIcon
            host={engine.host}
            name={engine.name}
            color={engine.color}
            className="size-5"
          />
          <span className="min-w-0 flex-1 truncate text-[13px] text-fg-muted">{engine.name}</span>
          <button
            type="button"
            onClick={() => onRestore(engine.id)}
            className="flex items-center gap-1 rounded-full px-2 py-1 text-[11px] text-fg-subtle transition hover:bg-tile hover:text-fg"
          >
            <Eye className="size-3.5" />
            恢复
          </button>
        </div>
      ))}
    </div>
  )
}
