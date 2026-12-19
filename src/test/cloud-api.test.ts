import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, requestJson } from '@/lib/api/cloud'
import { currentLocale, translateCurrent } from '@/lib/i18n'

afterEach(() => {
  vi.unstubAllGlobals()
})

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

function requestHeaders(fetchMock: ReturnType<typeof vi.fn>, index = 0) {
  const init = fetchMock.mock.calls[index][1] as RequestInit
  return new Headers(init.headers)
}

describe('云 API 请求语言头', () => {
  it('自动附加当前语言', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)

    await requestJson('/ping')

    expect(requestHeaders(fetchMock).get('accept-language')).toBe(
      currentLocale(),
    )
  })

  it('不覆盖调用方显式语言头', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)

    await requestJson('/ping', {
      headers: { 'accept-language': 'en-US' },
    })

    expect(requestHeaders(fetchMock).get('accept-language')).toBe('en-US')
  })
})

describe('云 API 错误契约', () => {
  it('网络失败返回可翻译的 network_error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('network down')),
    )

    await expect(requestJson('/ping')).rejects.toMatchObject({
      status: 0,
      code: 'network_error',
      message: translateCurrent('api.networkError'),
    } satisfies Partial<ApiError>)
  })

  it('非 JSON 错误使用 requestFailed 回退文案', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('bad gateway', {
          status: 502,
          headers: { 'content-type': 'text/plain' },
        }),
      ),
    )

    await expect(requestJson('/ping')).rejects.toMatchObject({
      status: 502,
      code: 'request_failed',
      message: translateCurrent('api.requestFailed'),
      payload: null,
    } satisfies Partial<ApiError>)
  })

  it('保留服务端 JSON 错误与业务 code', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(
          { error: '云端数据已被其他设备更新', code: 'version_conflict' },
          409,
        ),
      ),
    )

    await expect(requestJson('/ping')).rejects.toMatchObject({
      status: 409,
      code: 'version_conflict',
      message: '云端数据已被其他设备更新',
    } satisfies Partial<ApiError>)
  })
})
