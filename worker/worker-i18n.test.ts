import { describe, expect, it, vi } from 'vitest'
import app from './index'
import {
  parseAcceptLanguage,
  translateWorkerError,
  WORKER_ERROR_KEYS,
} from './i18n'
import type { WorkerLocale } from './i18n'
import type { Env } from './types'

const SITE_ORIGIN = 'https://nav.diaomao.icu'
const EXTENSION_ID = 'a'.repeat(32)
const EXTENSION_ORIGIN = `chrome-extension://${EXTENSION_ID}`

function makeEnvironment() {
  const assetsFetch = vi.fn(
    async () =>
      new Response('not found', {
        status: 404,
        headers: { 'content-type': 'text/plain' },
      }),
  )
  const env = {
    DB: {
      prepare() {
        throw new Error('unexpected database access')
      },
    } as unknown as D1Database,
    MEDIA: {} as R2Bucket,
    ASSETS: { fetch: assetsFetch } as unknown as Fetcher,
    CHROME_EXTENSION_ID: EXTENSION_ID,
  } satisfies Env
  return { env, assetsFetch }
}

function requestWithLanguage(language: string) {
  return {
    headers: {
      get: (name: string) =>
        name.toLowerCase() === 'accept-language' ? language : null,
    },
  }
}

describe('Worker 语言协商契约', () => {
  it('按 q 权重排序并保持同权重原始顺序', () => {
    expect(
      parseAcceptLanguage('en-US;q=0.5, ja-JP;q=0.9, zh-CN;q=0.8'),
    ).toBe('ja-JP')
    expect(parseAcceptLanguage('en-US;q=0.8, ja-JP;q=0.8')).toBe('en-US')
  })

  it('跳过 q=0 与非法条目', () => {
    expect(parseAcceptLanguage('en-US;q=0, ja-JP')).toBe('ja-JP')
    expect(parseAcceptLanguage('not_a_language!, ja-JP')).toBe('ja-JP')
    expect(parseAcceptLanguage('en-US;q=abc, ja-JP')).toBe('ja-JP')
  })

  it('兼容常见标签与通配符', () => {
    expect(parseAcceptLanguage('zh_TW')).toBe('zh-TW')
    expect(parseAcceptLanguage('zh-Hant')).toBe('zh-TW')
    expect(parseAcceptLanguage('en-GB')).toBe('en-US')
    expect(parseAcceptLanguage('ja')).toBe('ja-JP')
    expect(parseAcceptLanguage('*')).toBe('zh-CN')
  })

  it('空 header 回退到简体中文', () => {
    expect(parseAcceptLanguage('')).toBe('zh-CN')
    expect(parseAcceptLanguage(null)).toBe('zh-CN')
    expect(parseAcceptLanguage(undefined)).toBe('zh-CN')
  })

  it('四语未登录文案保持精确', () => {
    expect(
      translateWorkerError(requestWithLanguage('zh-CN'), 'common.unauthorized'),
    ).toBe('请先登录')
    expect(
      translateWorkerError(requestWithLanguage('zh-TW'), 'common.unauthorized'),
    ).toBe('請先登入')
    expect(
      translateWorkerError(requestWithLanguage('en-US'), 'common.unauthorized'),
    ).toBe('Please sign in first')
    expect(
      translateWorkerError(requestWithLanguage('ja-JP'), 'common.unauthorized'),
    ).toBe('先にログインしてください')
  })

  it('四语全部错误文案齐全且非空', () => {
    const locales: WorkerLocale[] = ['zh-CN', 'zh-TW', 'en-US', 'ja-JP']
    expect(WORKER_ERROR_KEYS.length).toBeGreaterThan(0)

    for (const locale of locales) {
      for (const key of WORKER_ERROR_KEYS) {
        const message = translateWorkerError(
          requestWithLanguage(locale),
          key,
        )
        expect(message.trim(), `${locale} ${key}`).toBeTruthy()
        expect(message, `${locale} ${key}`).not.toBe(key)
      }
    }
  })
})

describe('Worker 国际化契约', () => {
  it('未登录响应按请求语言返回', async () => {
    const { env } = makeEnvironment()
    const response = await app.request(
      `${SITE_ORIGIN}/api/me/profile`,
      { headers: { 'accept-language': 'ja-JP' } },
      env,
    )

    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({
      error: '先にログインしてください',
      code: 'unauthorized',
    })
  })

  it('API 404 保留 Accept-Language 的 Vary', async () => {
    const { env, assetsFetch } = makeEnvironment()
    const response = await app.request(`${SITE_ORIGIN}/api/missing`, {}, env)

    expect(assetsFetch).toHaveBeenCalledTimes(1)
    expect(response.status).toBe(404)
    expect(response.headers.get('vary')).toContain('Accept-Language')
  })

  it('合法扩展预检允许 Accept-Language 请求头', async () => {
    const { env } = makeEnvironment()
    const response = await app.request(
      `${SITE_ORIGIN}/api/me/profile`,
      {
        method: 'OPTIONS',
        headers: { origin: EXTENSION_ORIGIN },
      },
      env,
    )

    expect(response.status).toBe(204)
    expect(response.headers.get('access-control-allow-origin')).toBe(
      EXTENSION_ORIGIN,
    )
    expect(response.headers.get('access-control-allow-headers')).toContain(
      'Accept-Language',
    )
  })

  it('非法来源预检不返回允许来源', async () => {
    const { env } = makeEnvironment()
    const response = await app.request(
      `${SITE_ORIGIN}/api/me/profile`,
      {
        method: 'OPTIONS',
        headers: { origin: 'https://evil.example' },
      },
      env,
    )

    expect(response.status).toBe(403)
    expect(response.headers.get('access-control-allow-origin')).toBeNull()
    expect(await response.json()).toMatchObject({ code: 'origin_mismatch' })
  })
})
