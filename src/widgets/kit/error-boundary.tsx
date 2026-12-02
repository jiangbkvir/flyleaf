import { Component, type ErrorInfo, type ReactNode } from 'react'
import { WidgetError } from './states'

interface WidgetErrorBoundaryProps {
  children: ReactNode
  resetKey?: string
}

interface WidgetErrorBoundaryState {
  error: Error | null
}

export class WidgetErrorBoundary extends Component<
  WidgetErrorBoundaryProps,
  WidgetErrorBoundaryState
> {
  state: WidgetErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): WidgetErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[widget] render failed', error, info.componentStack)
  }

  componentDidUpdate(previous: WidgetErrorBoundaryProps) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }

  render() {
    if (this.state.error) {
      return (
        <WidgetError
          message="组件出错了，可以重试或删除该卡片"
          onRetry={() => this.setState({ error: null })}
        />
      )
    }
    return this.props.children
  }
}
