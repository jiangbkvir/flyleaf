import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useI18n } from '@/lib/i18n'
import { WidgetError } from './states'

interface WidgetErrorBoundaryProps {
  children: ReactNode
  resetKey?: string
}

interface WidgetErrorBoundaryState {
  error: Error | null
}

interface InnerProps extends WidgetErrorBoundaryProps {
  message: string
}

class WidgetErrorBoundaryInner extends Component<
  InnerProps,
  WidgetErrorBoundaryState
> {
  state: WidgetErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): WidgetErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[widget] render failed', error, info.componentStack)
  }

  componentDidUpdate(previous: InnerProps) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }

  render() {
    if (this.state.error) {
      return (
        <WidgetError
          message={this.props.message}
          onRetry={() => this.setState({ error: null })}
        />
      )
    }
    return this.props.children
  }
}

export function WidgetErrorBoundary(props: WidgetErrorBoundaryProps) {
  const { t } = useI18n()
  return (
    <WidgetErrorBoundaryInner
      {...props}
      message={t('widgets.kit.renderError')}
    />
  )
}
