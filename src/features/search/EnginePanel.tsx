import { useMemo, useState } from 'react'
import { Check, Search, Settings2 } from 'lucide-react'
import { EngineIcon } from '@/components/EngineIcon'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ENGINE_CATEGORIES } from '@/config/search-engines'
import { useApp } from '@/store/app-store'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'
import {
  engineCategoryLabel,
  engineDisplayName,
  engineMatchesKeyword,
} from '@/lib/model/search/engine-display'

export function EnginePanel({
  activeId,
  onSelect,
  onManage,
  className,
}: {
  activeId?: string
  onSelect: (id: string) => void
  onManage?: () => void
  className?: string
}) {
  const { visibleEngines } = useApp()
  const { t } = useI18n()
  const [filter, setFilter] = useState('')

  const grouped = useMemo(() => {
    const keyword = filter.trim()
    return ENGINE_CATEGORIES.map((category) => ({
      category,
      items: visibleEngines.filter(
        (engine) =>
          engine.category === category &&
          engineMatchesKeyword(t, engine, keyword),
      ),
    })).filter((group) => group.items.length > 0)
  }, [filter, t, visibleEngines])

  return (
    <div className={cn('flex max-h-[min(66svh,560px)] flex-col', className)}>
      <div className="flex items-center gap-2 border-b border-[var(--line)] px-3 pb-3 pt-1">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-fg-subtle" />
          <Input
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder={t('search.findEngine')}
            className="h-9 rounded-full pl-9"
          />
        </div>
        {onManage ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={onManage}
            className="shrink-0 rounded-full"
          >
            <Settings2 className="size-3.5" />
            {t('search.manage')}
          </Button>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-2">
        {grouped.length === 0 ? (
          <p className="py-10 text-center text-sm text-fg-muted">{t('search.noEngine')}</p>
        ) : null}
        {grouped.map((group, groupIndex) => (
          <section
            key={group.category}
            className="animate-enter pt-3"
            style={{ animationDelay: `${Math.min(groupIndex * 42, 210)}ms` }}
          >
            <h3 className="px-1 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-fg-subtle">
              {engineCategoryLabel(t, group.category)}
            </h3>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4">
              {group.items.map((engine, itemIndex) => {
                const active = engine.id === activeId
                return (
                  <button
                    key={engine.id}
                    type="button"
                    onClick={() => onSelect(engine.id)}
                    style={{
                      animationDelay: `${Math.min(itemIndex * 18, 140)}ms`,
                    }}
                    className={cn(
                      'animate-stagger-item flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors duration-200',
                      active
                        ? 'bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] text-fg'
                        : 'text-fg-muted hover:bg-tile hover:text-fg',
                    )}
                  >
                    <EngineIcon host={engine.host} name={engineDisplayName(t, engine)} color={engine.color} />
                    <span className="min-w-0 flex-1 truncate">{engineDisplayName(t, engine)}</span>
                    {active ? (
                      <Check className="animate-pop size-3.5 shrink-0 text-accent" />
                    ) : null}
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
