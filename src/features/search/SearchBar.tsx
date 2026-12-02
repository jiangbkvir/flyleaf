import { useEffect, useMemo, useRef, useState } from 'react'
import { CornerDownLeft, Search, X } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { buildSearchUrl } from '@/config/search-engines'
import { useIsMobile } from '@/lib/ui/use-media-query'
import { useApp } from '@/store/app-store'
import { buildSearchSuggestions, type SearchSuggestion } from '@/lib/model/bookmarks/search-suggestions'
import { cn, parseDirectUrl } from '@/lib/utils'
import { toast } from 'sonner'
import { LinkIcon } from '@/features/bookmarks'
import { useDailyQuote, useTypewriter } from './use-daily-quote'
import { EngineIcon } from './EngineIcon'
import { EnginePanel } from './EnginePanel'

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
    () => buildSearchSuggestions(visibleCategories, query),
    [query, visibleCategories],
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
    const anchor = document.createElement('a')
    anchor.href = suggestion.link.url
    anchor.target = '_blank'
    anchor.rel = 'noopener noreferrer'
    anchor.click()
  }

  function submit() {
    const trimmed = query.trim()
    if (!trimmed) {
      inputRef.current?.focus()
      return
    }
    const directUrl = parseDirectUrl(trimmed)
    if (!directUrl && !activeEngine) {
      toast.error('请先启用一个搜索引擎')
      return
    }
    const url = directUrl ?? buildSearchUrl(activeEngine!, trimmed)
    if (settings.search.openInNewTab) {
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.target = '_blank'
      anchor.rel = 'noopener noreferrer'
      anchor.click()
    } else {
      window.location.assign(url)
    }
  }

  const selectorButton = (
    <button
      type="button"
      className={cn(
        'group flex h-full shrink-0 items-center rounded-l-full text-sm font-medium text-fg transition-colors duration-200',
        showEngineName ? 'gap-2 px-3 md:px-4' : 'w-10 justify-center px-0',
      )}
      aria-label="选择搜索引擎"
    >
      {activeEngine ? (
        <span key={activeEngine.id} className="animate-pop flex">
          <EngineIcon
            host={activeEngine.host}
            name={activeEngine.name}
            color={activeEngine.color}
            className="size-6"
          />
        </span>
      ) : null}
      {showEngineName ? (
        <span className="hidden max-w-24 truncate sm:inline">
          {activeEngine?.name ?? '搜索引擎'}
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
                'flex h-full shrink-0 items-center rounded-l-full text-sm font-medium text-fg transition-colors duration-200',
                showEngineName ? 'gap-1.5 px-3.5' : 'w-10 justify-center px-0',
              )}
              aria-label="选择搜索引擎"
            >
              {activeEngine ? (
                <span key={activeEngine.id} className="animate-pop flex">
                  <EngineIcon
                    host={activeEngine.host}
                    name={activeEngine.name}
                    color={activeEngine.color}
                    className="size-6"
                  />
                </span>
              ) : null}
              {showEngineName ? (
                <span className="hidden max-w-20 truncate sm:inline">
                  {activeEngine?.name ?? '搜索引擎'}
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
            placeholder={quoteVisible ? ' ' : '/ 聚焦搜索 · Enter 搜索'}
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
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setShowSuggestions(false)
              setHighlightedIndex(0)
              inputRef.current?.focus()
            }}
            className="animate-pop mr-1 hidden size-8 shrink-0 items-center justify-center rounded-full text-fg-subtle transition-colors hover:text-fg sm:flex"
            aria-label="清空"
          >
            <X className="size-4" />
          </button>
        ) : null}

        <button
          type="button"
          onClick={submit}
          className="search-submit mr-2 my-auto flex size-6 shrink-0 items-center justify-center rounded-full text-accent"
          aria-label="搜索"
        >
          <Search className="size-6" strokeWidth={1.8} />
        </button>
      </div>

      {suggestionsVisible ? (
        <div
          id="search-suggestions"
          role="listbox"
          aria-label="匹配的书签"
          className="glass-panel search-suggestion-panel animate-pop absolute inset-x-0 top-[calc(100%+0.55rem)] z-40 overflow-hidden rounded-[22px] p-1.5"
        >
          <div className="flex items-center justify-between px-3 pb-1 pt-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-fg-subtle">
            <span>书签</span>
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
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onClick={() => openSuggestion(suggestion)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors duration-150',
                    index === highlightedIndex ? 'bg-tile-hover' : 'hover:bg-tile',
                  )}
                >
                  <LinkIcon link={suggestion.link} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-fg">
                      {suggestion.link.title}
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
            <span>↑↓ 选择</span>
            <span>Enter 打开</span>
          </div>
        </div>
      ) : null}
    </div>
  )
}
