import {
  Component,
  Suspense,
  type ErrorInfo,
  type ReactNode,
} from 'react'
import { AlertTriangle, Loader2, RefreshCw, X } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type LazyBoundaryVariant = 'page' | 'dialog'

interface LazyBoundaryProps {
  children: ReactNode
  label: string
  variant?: LazyBoundaryVariant
  resetKey?: string | number | boolean | null
  onClose?: () => void
}

interface LazyBoundaryState {
  error: Error | null
}

interface LazyBoundaryMessages {
  opening: string
  failedTitle: string
  description: string
  refreshPage: string
  closeFailedPrompt: string
  close: string
}

type LazyErrorBoundaryProps = LazyBoundaryProps & {
  messages: LazyBoundaryMessages
}

class LazyErrorBoundary extends Component<
  LazyErrorBoundaryProps,
  LazyBoundaryState
> {
  state: LazyBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): LazyBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[lazy] failed to load ${this.props.label}`, error, info.componentStack)
  }

  componentDidUpdate(previous: LazyBoundaryProps) {
    if (previous.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null })
    }
  }

  render() {
    if (this.state.error) {
      return (
        <LazyErrorFallback
          variant={this.props.variant ?? 'page'}
          onClose={this.props.onClose}
          messages={this.props.messages}
        />
      )
    }
    return this.props.children
  }
}

function LazyLoadingFallback({
  variant,
  opening,
}: {
  variant: LazyBoundaryVariant
  opening: string
}) {
  if (variant === 'dialog') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center p-4"
      >
        <span className="glass-panel flex items-center gap-2 rounded-full px-4 py-2 text-xs text-fg-muted shadow-lg">
          <Loader2 className="size-3.5 animate-spin text-accent" />
          {opening}
        </span>
      </div>
    )
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-svh items-center justify-center gap-2.5 px-5 text-sm text-fg-muted"
    >
      <Loader2 className="size-4 animate-spin text-accent" />
      {opening}
    </div>
  )
}

function LazyErrorFallback({
  variant,
  onClose,
  messages,
}: {
  variant: LazyBoundaryVariant
  onClose?: () => void
  messages: LazyBoundaryMessages
}) {
  const panel = (
    <section
      role="alert"
      className={cn(
        'glass-panel rounded-2xl border border-[var(--line)] p-5 text-center shadow-2xl',
        variant === 'dialog' ? 'w-full max-w-sm' : 'w-full max-w-md',
      )}
    >
      <span className="accent-soft mx-auto flex size-10 items-center justify-center rounded-xl text-amber-600 dark:text-amber-300">
        <AlertTriangle className="size-5" />
      </span>
      <h2 className="mt-3 text-sm font-semibold text-fg">{messages.failedTitle}</h2>
      <p className="mt-1.5 text-xs leading-relaxed text-fg-muted">
        {messages.description}
      </p>
      <div className="mt-4 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-medium text-[var(--accent-fg)] transition hover:brightness-110"
        >
          <RefreshCw className="size-3.5" />
          {messages.refreshPage}
        </button>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="glass-tile inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs text-fg-muted transition hover:text-fg"
          >
            <X className="size-3.5" />
            {messages.close}
          </button>
        ) : null}
      </div>
    </section>
  )

  if (variant === 'page') {
    return <div className="flex min-h-svh items-center justify-center px-5">{panel}</div>
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      {onClose ? (
        <button
          type="button"
          aria-label={messages.closeFailedPrompt}
          onClick={onClose}
          className="absolute inset-0 cursor-default bg-black/40 backdrop-blur-sm"
        />
      ) : null}
      <div className="relative w-full max-w-sm">{panel}</div>
    </div>
  )
}

export function LazyBoundary({
  children,
  label,
  variant = 'page',
  resetKey,
  onClose,
}: LazyBoundaryProps) {
  const { t } = useI18n()
  const messages: LazyBoundaryMessages = {
    opening: t('app.opening', { label }),
    failedTitle: t('app.openFailedTitle', { label }),
    description: t('app.openFailedDescription'),
    refreshPage: t('app.refreshPage'),
    closeFailedPrompt: t('app.closeFailedPrompt'),
    close: t('common.close'),
  }

  return (
    <LazyErrorBoundary
      label={label}
      variant={variant}
      resetKey={resetKey}
      onClose={onClose}
      messages={messages}
    >
      <Suspense
        fallback={
          <LazyLoadingFallback
            opening={messages.opening}
            variant={variant}
          />
        }
      >
        {children}
      </Suspense>
    </LazyErrorBoundary>
  )
}
