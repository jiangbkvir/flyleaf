import { describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/api/cloud'
import { adminNotesErrorMessage } from '@/features/admin-notes'
import {
  LocalizedError,
  localizedErrorMessage,
  translateCurrent,
} from '@/lib/i18n'

describe('本地化错误契约', () => {
  it('透出已本地化错误并隐藏未知异常原文', () => {
    expect(localizedErrorMessage(new LocalizedError('网络不可用'), '兜底')).toBe(
      '网络不可用',
    )
    expect(localizedErrorMessage(new Error('upstream exploded'), '兜底')).toBe(
      '兜底',
    )
    expect(localizedErrorMessage(null, '兜底')).toBe('兜底')
    expect(localizedErrorMessage(new LocalizedError('   '), '兜底')).toBe('兜底')
  })
})

describe('管理员留言错误映射', () => {
  const fallback = '留言操作失败'

  it('已本地化错误直接展示，普通异常使用兜底', () => {
    expect(
      adminNotesErrorMessage(new LocalizedError('已知错误'), fallback, translateCurrent),
    ).toBe('已知错误')
    expect(
      adminNotesErrorMessage(new Error('server raw message'), fallback, translateCurrent),
    ).toBe(fallback)
  })

  it.each([
    [0, 'adminNotes.errors.network'],
    [401, 'adminNotes.errors.unauthorized'],
    [403, 'adminNotes.errors.forbidden'],
    [404, 'adminNotes.errors.notFound'],
    [409, 'adminNotes.errors.conflict'],
    [429, 'adminNotes.errors.rateLimited'],
  ] as const)('HTTP %s 使用对应的本地文案', (status, key) => {
    expect(
      adminNotesErrorMessage(
        new ApiError(status, 'server raw message'),
        fallback,
        translateCurrent,
      ),
    ).toBe(translateCurrent(key))
  })

  it('未知 HTTP 状态不展示服务端原文', () => {
    expect(
      adminNotesErrorMessage(
        new ApiError(418, 'teapot raw message'),
        fallback,
        translateCurrent,
      ),
    ).toBe(fallback)
  })
})
