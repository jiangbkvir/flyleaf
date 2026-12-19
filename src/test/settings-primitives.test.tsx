import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  SettingsActionRow,
  SettingsField,
  SettingsRow,
  SettingsRowList,
  SettingsSection,
} from '@/components/settings/SettingsSection'

describe('设置页基础组件', () => {
  it('渲染分组标题、描述与内容', () => {
    render(
      <SettingsSection title="主题与明暗" description="统一调整界面外观。">
        <p>分组内容</p>
      </SettingsSection>,
    )

    expect(
      screen.getByRole('heading', { level: 3, name: '主题与明暗' }),
    ).toBeInTheDocument()
    expect(screen.getByText('统一调整界面外观。')).toBeInTheDocument()
    expect(screen.getByText('分组内容')).toBeInTheDocument()
  })

  it('用可分隔的行列表承载直接子项', () => {
    const { container } = render(
      <SettingsRowList>
        <SettingsRow label="第一项" />
        <SettingsRow label="第二项" />
      </SettingsRowList>,
    )

    const list = container.firstElementChild
    expect(list).toHaveClass('divide-y')
    expect(list?.children).toHaveLength(2)
    expect(screen.getByText('第一项')).toBeInTheDocument()
    expect(screen.getByText('第二项')).toBeInTheDocument()
  })

  it('操作行可点击，禁用后不再触发操作', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    const { rerender } = render(
      <SettingsActionRow label="导出备份" onClick={onClick} />,
    )

    await user.click(screen.getByRole('button', { name: '导出备份' }))
    expect(onClick).toHaveBeenCalledTimes(1)

    rerender(<SettingsActionRow label="导出备份" onClick={onClick} disabled />)
    const disabledRow = screen.getByRole('button', { name: '导出备份' })
    expect(disabledRow).toBeDisabled()
    fireEvent.click(disabledRow)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('字段标签通过 htmlFor 关联输入框', () => {
    render(
      <SettingsField label="API 地址" htmlFor="settings-api">
        <input id="settings-api" defaultValue="https://api.example.com" />
      </SettingsField>,
    )

    expect(screen.getByLabelText('API 地址')).toHaveValue(
      'https://api.example.com',
    )
  })

  it('没有关联输入框时不渲染无效 label', () => {
    render(
      <SettingsField label="主题色">
        <button type="button">选择颜色</button>
      </SettingsField>,
    )

    expect(screen.getByText('主题色').tagName).toBe('DIV')
    expect(screen.queryByLabelText('主题色')).not.toBeInTheDocument()
  })

  it('兼容旧 SettingsRow 的 label、description 与 children 用法', () => {
    render(
      <SettingsRow label="显示时间" description="在搜索框上方显示时钟。">
        <button type="button">切换</button>
      </SettingsRow>,
    )

    expect(screen.getByText('显示时间')).toBeInTheDocument()
    expect(screen.getByText('在搜索框上方显示时钟。')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '切换' })).toBeInTheDocument()
  })
})
