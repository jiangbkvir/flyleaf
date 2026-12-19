import { AnimatePresence, m } from 'motion/react'
import { CornerDownLeft } from 'lucide-react'
import { LinkIcon } from '@/components/LinkIcon'
import type { SearchSuggestion } from '@/lib/model/bookmarks/search-suggestions'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'
import { siteLinkTitle } from '@/lib/model/bookmarks/site-display'

export function SearchSuggestions({
  visible,
  suggestions,
  highlightedIndex,
  onHighlight,
  onOpen,
}: {
  visible: boolean
  suggestions: SearchSuggestion[]
  highlightedIndex: number
  onHighlight: (index: number) => void
  onOpen: (suggestion: SearchSuggestion) => void
}) {
  const { t } = useI18n()
  return (
    <AnimatePresence>
      {visible ? (
        <m.div
          id="search-suggestions"
          role="listbox"
          aria-label={t('search.matchedBookmarks')}
          initial={{ opacity: 0, y: -8, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -5, scale: 0.99 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="glass-panel search-suggestion-panel absolute inset-x-0 top-[calc(100%+0.55rem)] z-40 overflow-hidden rounded-[22px] p-1.5"
        >
          <div className="flex items-center justify-between px-3 pb-1 pt-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-fg-subtle">
            <span>{t('search.bookmarks')}</span>
            <span>{suggestions.length}</span>
          </div>
          <ul className="max-h-[min(360px,42svh)] overflow-y-auto overscroll-contain">
            {suggestions.map((suggestion, index) => (
              <li key={suggestion.key}>
                <button
                  id={`search-suggestion-${index}`}
                  type="button"
                  role="option"
                  aria-selected={index === highlightedIndex}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => onHighlight(index)}
                  onClick={() => onOpen(suggestion)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors duration-150',
                    index === highlightedIndex ? 'bg-tile-hover' : 'hover:bg-tile',
                  )}
                >
                  <LinkIcon link={suggestion.link} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-fg">
                      {siteLinkTitle(t, suggestion.link)}
                    </span>
                    <span className="block truncate text-[11px] text-fg-subtle">
                      {suggestion.host}
                      {suggestion.categoryName ? ` · ${suggestion.categoryName}` : ''}
                    </span>
                  </span>
                  <CornerDownLeft
                    className={cn(
                      'size-3.5 shrink-0 transition-opacity duration-150',
                      index === highlightedIndex ? 'opacity-60' : 'opacity-0',
                    )}
                  />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-end gap-3 px-3 pb-1 pt-1.5 text-[10px] text-fg-subtle">
            <span>{t('search.selectHint')}</span>
            <span>{t('search.openHint')}</span>
          </div>
        </m.div>
      ) : null}
    </AnimatePresence>
  )
}
