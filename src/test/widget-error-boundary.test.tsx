import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WidgetErrorBoundary } from '@/widgets/kit/error-boundary'

function Broken(): never {
  throw new Error('boom')
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('小组件错误边界', () => {
  it('单个组件渲染失败时展示兜底提示', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(
      <WidgetErrorBoundary resetKey="a">
        <Broken />
      </WidgetErrorBoundary>,
    )
    expect(screen.getByText('组件出错了，可以重试或删除该卡片')).toBeInTheDocument()
  })

  it('切换实例后自动恢复渲染', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { rerender } = render(
      <WidgetErrorBoundary resetKey="a">
        <Broken />
      </WidgetErrorBoundary>,
    )
    rerender(
      <WidgetErrorBoundary resetKey="b">
        <span>恢复正常</span>
      </WidgetErrorBoundary>,
    )
    expect(screen.getByText('恢复正常')).toBeInTheDocument()
  })
})
