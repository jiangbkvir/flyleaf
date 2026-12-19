import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { EngineIcon } from '@/components/EngineIcon'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { MotionIconButton } from '@/components/motion/MotionIconControl'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { buildSearchUrl } from '@/config/search-engines'
import { useIsMobile } from '@/lib/ui/use-media-query'
import { useApp } from '@/store/app-store'
import { buildSearchSuggestions, type SearchSuggestion } from '@/lib/model/bookmarks/search-suggestions'
import {
  siteCategoryLabel,
  siteLinkTitle,
} from '@/lib/model/bookmarks/site-display'
import { openExternalUrl } from '@/lib/platform/navigation'
import { cn, parseDirectUrl } from '@/lib/utils'
import { toast } from 'sonner'
import { useDailyQuote, useTypewriter } from './use-daily-quote'
import { EnginePanel } from './EnginePanel'
import { SearchSuggestions } from './SearchSuggestions'
import { useI18n } from '@/lib/i18n'
import { engineDisplayName } from '@/lib/model/search/engine-display'

export function SearchBar({
  onManageEngines,
  className,
  readOnly = false,
}: {
  onManageEngines?: () => void
  className?: string
  readOnly?: boolean
}) {
  const { activeEngine, settings, updateSearch, visibleCategories, recordLinkVisit } = useApp()
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const quoteScrollRef = useRef<HTMLDivElement>(null)
  const isMobile = useIsMobile()
  const showEngineName = settings.search.showEngineName === true
  const dailyQuote = useDailyQuote()
  const typedQuote = useTypewriter(dailyQuote)
  const quoteVisible =
    !query && !focused && settings.quote?.showInSearch !== false && dailyQuote
  const suggestions = useMemo(
    () =>
      buildSearchSuggestions(visibleCategories, query, undefined, {
        title: (link) => siteLinkTitle(t, link),
        description: (link) =>
          link.description
            ? link.description
            : siteLinkTitle(t, link),
        category: (category) => siteCategoryLabel(t, category),
      }),
    [query, t, visibleCategories],
  )
  const suggestionsVisible = showSuggestions && suggestions.length > 0

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      if (event.key === '/' && !typing) {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (!showSuggestions) return
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setShowSuggestions(false)
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [showSuggestions])

  useEffect(() => {
    const box = quoteScrollRef.current
    if (!box) return
    box.scrollLeft = Math.max(0, box.scrollWidth - box.clientWidth)
  }, [typedQuote])

  function openSuggestion(suggestion: SearchSuggestion) {
    setShowSuggestions(false)
    if (!readOnly) recordLinkVisit(suggestion.link)
    openExternalUrl(suggestion.link.url, settings.search.openInNewTab)
  }

  function submit() {
    const trimmed = query.trim()
    if (!trimmed) {
      inputRef.current?.focus()
      return
    }
    const directUrl = parseDirectUrl(trimmed)
    if (!directUrl && !activeEngine) {
      toast.error(t('search.enableEngine'))
      return
    }
    const url = directUrl ?? buildSearchUrl(activeEngine!, trimmed)
    openExternalUrl(url, settings.search.openInNewTab)
  }

  const selectorButton = (
    <button
      type="button"
      className={cn(
        'group flex h-full shrink-0 items-center rounded-l-full text-sm font-medium text-fg transition-colors duration-200',
        showEngineName ? 'gap-2 px-3 md:px-4' : 'w-10 justify-center px-0',
      )}
      aria-label={t('search.selectEngine')}
    >
      {activeEngine ? (
        <span className="flex transition-transform duration-300 ease-out group-hover:-rotate-3 group-hover:scale-110">
          <span key={activeEngine.id} className="animate-pop flex">
            <EngineIcon
              host={activeEngine.host}
              name={engineDisplayName(t, activeEngine)}
              color={activeEngine.color}
              className="size-6"
            />
          </span>
        </span>
      ) : null}
      {showEngineName ? (
        <span className="hidden max-w-24 truncate sm:inline">
          {activeEngine
            ? engineDisplayName(t, activeEngine)
            : t('search.enginePlaceholder')}
        </span>
      ) : null}
    </button>
  )

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      <div className="glass-panel search-shell flex h-16 items-center rounded-full">
        {isMobile ? (
          <>
            <button
              type="button"
              onClick={() => {
                setShowSuggestions(false)
                setOpen(true)
              }}
              className={cn(
                'group flex h-full shrink-0 items-center rounded-l-full text-sm font-medium text-fg transition-colors duration-200',
                showEngineName ? 'gap-1.5 px-3.5' : 'w-10 justify-center px-0',
              )}
              aria-label={t('search.selectEngine')}
            >
              {activeEngine ? (
                <span className="flex transition-transform duration-300 ease-out group-hover:-rotate-3 group-hover:scale-110">
                  <span key={activeEngine.id} className="animate-pop flex">
                    <EngineIcon
                      host={activeEngine.host}
                      name={engineDisplayName(t, activeEngine)}
                      color={activeEngine.color}
                      className="size-6"
                    />
                  </span>
                </span>
              ) : null}
              {showEngineName ? (
                <span className="hidden max-w-20 truncate sm:inline">
                  {activeEngine
                    ? engineDisplayName(t, activeEngine)
                    : t('search.enginePlaceholder')}
                </span>
              ) : null}
            </button>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogContent className="max-w-lg p-2" aria-describedby={undefined}>
                <EnginePanel
                  activeId={activeEngine?.id}
                  onSelect={(id) => {
                    updateSearch({ engineId: id })
                    setOpen(false)
                  }}
                  onManage={readOnly ? undefined : () => {
                    setOpen(false)
                    onManageEngines?.()
                  }}
                  className="max-h-[70svh]"
                />
              </DialogContent>
            </Dialog>
          </>
        ) : (
          <Popover
            open={open}
            onOpenChange={(nextOpen) => {
              setOpen(nextOpen)
              if (nextOpen) setShowSuggestions(false)
            }}
          >
            <PopoverTrigger asChild>{selectorButton}</PopoverTrigger>
            <PopoverContent
              className="max-h-[min(540px,calc(50svh-64px))] w-[min(680px,calc(100vw-3rem))] overflow-hidden p-2"
              align="start"
            >
              <EnginePanel
                activeId={activeEngine?.id}
                onSelect={(id) => {
                  updateSearch({ engineId: id })
                  setOpen(false)
                }}
                onManage={readOnly ? undefined : () => {
                  setOpen(false)
                  onManageEngines?.()
                }}
                className="max-h-[min(524px,calc(50svh-80px))]"
              />
            </PopoverContent>
          </Popover>
        )}

        <div
          className="relative flex h-full min-w-0 flex-1 items-center"
          onClick={() => inputRef.current?.focus()}
        >
          <input
            ref={inputRef}
            data-search-input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setHighlightedIndex(0)
              setShowSuggestions(event.target.value.trim().length > 0)
            }}
            onFocus={() => {
              setFocused(true)
              if (query.trim()) setShowSuggestions(true)
            }}
            onBlur={() => setFocused(false)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' && suggestionsVisible) {
                event.preventDefault()
                setHighlightedIndex((current) => (current + 1) % suggestions.length)
                return
              }
              if (event.key === 'ArrowUp' && suggestionsVisible) {
                event.preventDefault()
                setHighlightedIndex(
                  (current) => (current - 1 + suggestions.length) % suggestions.length,
                )
                return
              }
              if (event.key === 'Escape' && suggestionsVisible) {
                event.preventDefault()
                setShowSuggestions(false)
                return
              }
              if (event.key === 'Enter') {
                event.preventDefault()
                if (suggestionsVisible) {
                  const suggestion = suggestions[Math.min(highlightedIndex, suggestions.length - 1)]
                  if (suggestion) openSuggestion(suggestion)
                } else {
                  submit()
                }
              }
            }}
            role="combobox"
            aria-expanded={suggestionsVisible}
            aria-controls={suggestionsVisible ? 'search-suggestions' : undefined}
            aria-autocomplete="list"
            aria-activedescendant={
              suggestionsVisible ? `search-suggestion-${highlightedIndex}` : undefined
            }
            placeholder={quoteVisible ? ' ' : t('search.focusPlaceholder')}
            className="search-input h-full w-full min-w-0 bg-transparent px-2 text-[15px] text-fg outline-none placeholder:text-fg-subtle md:text-base"
            spellCheck={false}
            autoComplete="off"
          />
          {quoteVisible ? (
            <div
              ref={quoteScrollRef}
              className="quote-scroll pointer-events-none absolute inset-0 flex items-center overflow-hidden px-2"
            >
              <span
                className="quote-text whitespace-nowrap text-[15px] text-fg-subtle md:text-base"
              >
                {typedQuote}
              </span>
            </div>
          ) : null}
        </div>

        {query ? (
          <MotionIconButton
            onClick={() => {
              setQuery('')
              setShowSuggestions(false)
              setHighlightedIndex(0)
              inputRef.current?.focus()
            }}
            effect="pop"
            interaction="pop"
            className="mr-1 hidden size-8 shrink-0 items-center justify-center rounded-full text-fg-subtle transition-colors hover:text-fg sm:flex"
            aria-label={t('search.clear')}
            icon={<X className="size-4" />}
          />
        ) : null}

        <MotionIconButton
          onClick={submit}
          effect="pop"
          interaction="pop"
          className="search-submit mr-2 my-auto flex size-6 shrink-0 items-center justify-center rounded-full text-accent"
          aria-label={t('search.submit')}
          icon={<Search className="size-6" strokeWidth={1.8} />}
        />
      </div>

      <SearchSuggestions
        visible={suggestionsVisible}
        suggestions={suggestions}
        highlightedIndex={highlightedIndex}
        onHighlight={setHighlightedIndex}
        onOpen={openSuggestion}
      />
    </div>
  )
}
