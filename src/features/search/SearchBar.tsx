import { useEffect, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { buildSearchUrl } from '@/config/search-engines'
import { useIsMobile } from '@/hooks/use-media-query'
import { useApp } from '@/store/app-store'
import { cn, parseDirectUrl } from '@/lib/utils'
import { toast } from 'sonner'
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
  const { activeEngine, settings, updateSearch } = useApp()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const isMobile = useIsMobile()
  const showEngineName = settings.search.showEngineName === true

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
    <div className={cn('relative w-full', className)}>
      <div className="glass-panel search-shell flex h-16 items-center rounded-full">
        {isMobile ? (
          <>
            <button
              type="button"
              onClick={() => setOpen(true)}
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
          <Popover open={open} onOpenChange={setOpen}>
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

        <input
          ref={inputRef}
          data-search-input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              submit()
            }
          }}
          placeholder="/ 聚焦搜索 · Enter 搜索"
          className="search-input h-full min-w-0 flex-1 bg-transparent px-2 text-[15px] text-fg outline-none placeholder:text-fg-subtle md:text-base"
          spellCheck={false}
          autoComplete="off"
        />

        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('')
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
    </div>
  )
}
