import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

function renderCard({
  resetKey = 'first',
  immersive = false,
  onDelete = vi.fn(),
  onDuplicate = vi.fn(),
  onRename = vi.fn(),
  onUngroup = vi.fn(),
  onSettings = vi.fn(),
}: {
  resetKey?: string
  immersive?: boolean
  onDelete?: () => void
  onDuplicate?: () => void
  onRename?: () => void
  onUngroup?: () => void
  onSettings?: () => void
} = {}) {
  const view = render(
    <DashboardCard
      title="测试卡片"
      label="测试卡片"
      icon={<span>图标</span>}
      inlineSettings={<span>设置内容</span>}
      resetKey={resetKey}
      fullscreenPresentation={immersive ? 'immersive' : 'card'}
      onDelete={onDelete}
      onDuplicate={onDuplicate}
      onRename={onRename}
      onUngroup={onUngroup}
      onSettings={onSettings}
    >
      <InlineSettingsTrigger />
    </DashboardCard>,
  )
  return { ...view, handlers: { onDelete, onDuplicate, onRename, onUngroup, onSettings } }
}

async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: '卡片设置' }))
  return screen.findByRole('menu')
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
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    value: undefined,
  })
  delete (document.documentElement as Partial<HTMLElement>).requestFullscreen
})

describe('仪表盘卡片产品交互', () => {
  it('菜单中的复制、重命名、移出组合与删除分别触发回调', async () => {
    const user = userEvent.setup()
    const { handlers } = renderCard()

    let menu = await openMenu(user)
    await user.click(within(menu).getByRole('menuitem', { name: '复制卡片' }))
    expect(handlers.onDuplicate).toHaveBeenCalledOnce()

    menu = await openMenu(user)
    await user.click(within(menu).getByRole('menuitem', { name: '重命名卡片' }))
    expect(handlers.onRename).toHaveBeenCalledOnce()

    menu = await openMenu(user)
    await user.click(within(menu).getByRole('menuitem', { name: '从组合中移出' }))
    expect(handlers.onUngroup).toHaveBeenCalledOnce()

    menu = await openMenu(user)
    await user.click(within(menu).getByRole('menuitem', { name: '删除卡片' }))
    expect(handlers.onDelete).toHaveBeenCalledOnce()
  })

  it('从菜单打开组件设置时关闭正文行内设置', async () => {
    const user = userEvent.setup()
    const { handlers } = renderCard()

    await user.click(screen.getByRole('button', { name: '打开组件设置' }))
    expect(screen.getByRole('region', { name: '测试卡片设置' })).toBeInTheDocument()

    const menu = await openMenu(user)
    await user.click(within(menu).getByRole('menuitem', { name: '组件设置' }))

    expect(handlers.onSettings).toHaveBeenCalledOnce()
    expect(screen.queryByRole('region', { name: '测试卡片设置' })).not.toBeInTheDocument()
  })

  it('resetKey 变化时自动收起行内设置', async () => {
    const user = userEvent.setup()
    const { rerender } = renderCard()

    await user.click(screen.getByRole('button', { name: '打开组件设置' }))
    expect(screen.getByRole('region', { name: '测试卡片设置' })).toBeInTheDocument()

    rerender(
      <DashboardCard
        title="测试卡片"
        label="测试卡片"
        icon={<span>图标</span>}
        inlineSettings={<span>设置内容</span>}
        resetKey="second"
      >
        <InlineSettingsTrigger />
      </DashboardCard>,
    )

    await waitFor(() => {
      expect(screen.queryByRole('region', { name: '测试卡片设置' })).not.toBeInTheDocument()
    })
  })

  it('沉浸式全屏隐藏标题栏与退出按钮，并可按 Escape 关闭', async () => {
    const user = userEvent.setup()
    renderCard({ immersive: true })

    await user.click(screen.getByRole('button', { name: '全屏查看测试卡片' }))
    const dialog = screen.getByRole('dialog', { name: '测试卡片 全屏查看' })

    expect(dialog).toHaveAttribute('data-fullscreen-presentation', 'immersive')
    expect(within(dialog).queryByRole('heading', { name: '测试卡片' })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: '退出全屏' })).not.toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: '打开组件设置' })).toBeInTheDocument()
    expect(document.body.style.overflow).toBe('hidden')

    fireEvent.keyDown(window, { key: 'Escape' })

    expect(screen.queryByRole('dialog', { name: '测试卡片 全屏查看' })).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe('')
  })

  it('点击全屏遮罩关闭，不误触卡片正文', async () => {
    const user = userEvent.setup()
    renderCard()

    await user.click(screen.getByRole('button', { name: '全屏查看测试卡片' }))
    const dialog = screen.getByRole('dialog', { name: '测试卡片 全屏查看' })
    fireEvent.mouseDown(dialog)

    expect(screen.queryByRole('dialog', { name: '测试卡片 全屏查看' })).not.toBeInTheDocument()
  })

  it('浏览器退出原生全屏时同步关闭页面内全屏', async () => {
    let fullscreenElement: Element | null = null
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => fullscreenElement,
    })
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      configurable: true,
      value: vi.fn(async () => {
        fullscreenElement = document.documentElement
      }),
    })
    const user = userEvent.setup()
    renderCard({ immersive: true })

    await user.click(screen.getByRole('button', { name: '全屏查看测试卡片' }))
    expect(screen.getByRole('dialog', { name: '测试卡片 全屏查看' })).toBeInTheDocument()

    act(() => {
      fullscreenElement = null
      document.dispatchEvent(new Event('fullscreenchange'))
    })

    expect(screen.queryByRole('dialog', { name: '测试卡片 全屏查看' })).not.toBeInTheDocument()
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      value: undefined,
    })
    delete (document.documentElement as Partial<HTMLElement>).requestFullscreen
  })
})
