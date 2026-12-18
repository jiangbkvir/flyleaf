import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardCard } from '@/widgets/frame/DashboardCard'
import { useWidgetActions } from '@/widgets/kit/actions'

function InlineSettingsTrigger() {
  const { openInlineSettings } = useWidgetActions()
  return (
    <button type="button" onClick={openInlineSettings}>
      打开组件设置
    </button>
  )
}

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  document.body.style.overflow = ''
})

describe('仪表盘卡片外壳', () => {
  it('打开并退出全屏 Portal', () => {
    render(
      <DashboardCard title="测试卡片" label="测试卡片" icon={<span>图标</span>}>
        <span>卡片正文</span>
      </DashboardCard>,
    )

    expect(screen.getByText('卡片正文')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '全屏查看测试卡片' }))

    expect(
      screen.getByRole('dialog', { name: '测试卡片 全屏查看' }),
    ).toBeInTheDocument()
    expect(document.body.style.overflow).toBe('hidden')

    fireEvent.click(screen.getByRole('button', { name: '退出全屏' }))
    expect(
      screen.queryByRole('dialog', { name: '测试卡片 全屏查看' }),
    ).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe('')
  })

  it('从正文展开行内设置并可收起', () => {
    render(
      <DashboardCard
        title="测试卡片"
        label="测试卡片"
        icon={<span>图标</span>}
        inlineSettings={<span>设置内容</span>}
      >
        <InlineSettingsTrigger />
      </DashboardCard>,
    )

    fireEvent.click(screen.getByRole('button', { name: '打开组件设置' }))
    expect(
      screen.getByRole('region', { name: '测试卡片设置' }),
    ).toBeInTheDocument()
    expect(screen.getByText('设置内容')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '收起组件设置' }))
    expect(
      screen.queryByRole('region', { name: '测试卡片设置' }),
    ).not.toBeInTheDocument()
  })
})
