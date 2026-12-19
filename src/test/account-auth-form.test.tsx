import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LocalizedError } from '@/lib/i18n'

const account = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
}))
const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}))

vi.mock('@/store/account-store', () => ({
  useAccount: () => account,
}))

vi.mock('sonner', () => ({ toast }))

vi.mock('@/components/TurnstileField', () => ({
  TurnstileField: ({ onToken }: { onToken: (token: string) => void }) => (
    <button type="button" onClick={() => onToken('turnstile-token')}>
      生成验证令牌
    </button>
  ),
}))

import { AccountAuthForm } from '../features/account/AccountAuthForm'

function fillLogin(email = 'alice@example.com', password = 'password123') {
  return {
    email,
    password,
    emailInput: screen.getByLabelText('邮箱'),
    passwordInput: screen.getByLabelText('密码'),
  }
}

beforeEach(() => {
  account.login.mockReset()
  account.register.mockReset()
  toast.success.mockReset()
  toast.error.mockReset()
})

afterEach(() => {
  cleanup()
})

describe('账户登录注册表单', () => {
  it('登录成功时传出所有字段并提示成功', async () => {
    account.login.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<AccountAuthForm />)
    const fields = fillLogin()

    await user.type(fields.emailInput, fields.email)
    await user.type(fields.passwordInput, fields.password)
    await user.click(screen.getByRole('button', { name: '生成验证令牌' }))
    await user.click(screen.getByRole('button', { name: '登录' }))

    await waitFor(() => {
      expect(account.login).toHaveBeenCalledWith({
        email: fields.email,
        password: fields.password,
        turnstileToken: 'turnstile-token',
      })
    })
    expect(toast.success).toHaveBeenCalledWith('登录成功')
  })

  it('登录失败时展示服务端错误并恢复可提交状态', async () => {
    account.login.mockRejectedValueOnce(new LocalizedError('邮箱或密码错误'))
    const user = userEvent.setup()
    render(<AccountAuthForm />)
    const fields = fillLogin()

    await user.type(fields.emailInput, fields.email)
    await user.type(fields.passwordInput, fields.password)
    await user.click(screen.getByRole('button', { name: '登录' }))

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('邮箱或密码错误')
    })
    expect(screen.getByRole('button', { name: '登录' })).toBeEnabled()
  })

  it('未知异常不展示原始错误文本而使用本地兜底', async () => {
    account.login.mockRejectedValueOnce(new Error('upstream credentials failed'))
    const user = userEvent.setup()
    render(<AccountAuthForm />)
    const fields = fillLogin()

    await user.type(fields.emailInput, fields.email)
    await user.type(fields.passwordInput, fields.password)
    await user.click(screen.getByRole('button', { name: '登录' }))

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('操作失败，请稍后重试')
    })
  })

  it('注册两次密码不一致时不调用注册接口', async () => {
    const user = userEvent.setup()
    render(<AccountAuthForm />)
    await user.click(screen.getByRole('tab', { name: '注册' }))

    await user.type(screen.getByLabelText('昵称'), 'Alice')
    await user.type(screen.getByLabelText('邮箱'), 'alice@example.com')
    await user.type(screen.getByLabelText('密码'), 'password123')
    await user.type(screen.getByLabelText('确认密码'), 'password456')
    await user.click(screen.getByRole('button', { name: '创建账户' }))

    expect(account.register).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith('两次输入的密码不一致')
  })

  it('注册成功时提交昵称与验证令牌并提示账户已创建', async () => {
    account.register.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<AccountAuthForm />)
    await user.click(screen.getByRole('tab', { name: '注册' }))

    await user.type(screen.getByLabelText('昵称'), 'Alice')
    await user.type(screen.getByLabelText('邮箱'), 'alice@example.com')
    await user.type(screen.getByLabelText('密码'), 'password123')
    await user.type(screen.getByLabelText('确认密码'), 'password123')
    await user.click(screen.getByRole('button', { name: '生成验证令牌' }))
    await user.click(screen.getByRole('button', { name: '创建账户' }))

    await waitFor(() => {
      expect(account.register).toHaveBeenCalledWith({
        email: 'alice@example.com',
        password: 'password123',
        displayName: 'Alice',
        turnstileToken: 'turnstile-token',
      })
    })
    expect(toast.success).toHaveBeenCalledWith('账户已创建')
  })

  it('请求进行中禁用提交按钮，避免重复发起登录', async () => {
    let resolveLogin: (() => void) | undefined
    account.login.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveLogin = resolve
        }),
    )
    const user = userEvent.setup()
    render(<AccountAuthForm />)
    const fields = fillLogin()

    await user.type(fields.emailInput, fields.email)
    await user.type(fields.passwordInput, fields.password)
    const submit = screen.getByRole('button', { name: '登录' })
    await user.click(submit)

    await waitFor(() => {
      expect(account.login).toHaveBeenCalledTimes(1)
    })
    expect(submit).toBeDisabled()
    await user.click(submit)
    expect(account.login).toHaveBeenCalledTimes(1)

    resolveLogin?.()
    await waitFor(() => expect(submit).toBeEnabled())
  })
})
