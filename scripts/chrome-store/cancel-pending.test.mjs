// @vitest-environment node

import { describe, expect, it, vi } from 'vitest'
import {
  CHROME_WEB_STORE_API_BASE,
  PENDING_REVIEW_STATE,
  cancelPendingSubmission,
  readCancelPendingConfig,
  shouldCancelSubmission,
} from './cancel-pending.mjs'

const publisherId = 'publisher-id'
const extensionId = 'kogojngabjhbfjiabciocdlbgimplaab'
const accessToken = ['test', 'access', 'token'].join('-')

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  }
}

function statusBody(state) {
  return {
    submittedItemRevisionStatus: state ? { state } : undefined,
  }
}

function fetchStatusUrl() {
  return `${CHROME_WEB_STORE_API_BASE}/publishers/${publisherId}/items/${extensionId}:fetchStatus`
}

function cancelSubmissionUrl() {
  return `${CHROME_WEB_STORE_API_BASE}/publishers/${publisherId}/items/${extensionId}:cancelSubmission`
}

describe('Chrome Web Store 待审核提交判断', () => {
  it('只有 PENDING_REVIEW 触发撤销', () => {
    expect(shouldCancelSubmission(statusBody(PENDING_REVIEW_STATE))).toBe(true)
    for (const state of [
      undefined,
      'ITEM_STATE_UNSPECIFIED',
      'STAGED',
      'PUBLISHED',
      'REJECTED',
      'CANCELLED',
    ]) {
      expect(shouldCancelSubmission(statusBody(state)), String(state)).toBe(
        false,
      )
    }
  })

  it('读取 CI 环境变量并校验轮询参数', () => {
    expect(
      readCancelPendingConfig({
        CHROME_WEB_STORE_ACCESS_TOKEN: accessToken,
        CHROME_WEB_STORE_PUBLISHER_ID: publisherId,
        CHROME_WEB_STORE_EXTENSION_ID: extensionId,
        CHROME_WEB_STORE_CANCEL_POLL_ATTEMPTS: '3',
        CHROME_WEB_STORE_CANCEL_POLL_INTERVAL_MS: '250',
      }),
    ).toEqual({
      accessToken,
      publisherId,
      extensionId,
      pollAttempts: 3,
      pollIntervalMs: 250,
    })
    expect(() => readCancelPendingConfig({})).toThrow(
      'CHROME_WEB_STORE_ACCESS_TOKEN',
    )
    expect(() =>
      readCancelPendingConfig({
        CHROME_WEB_STORE_ACCESS_TOKEN: accessToken,
        CHROME_WEB_STORE_PUBLISHER_ID: publisherId,
        CHROME_WEB_STORE_EXTENSION_ID: extensionId,
        CHROME_WEB_STORE_CANCEL_POLL_ATTEMPTS: '0',
      }),
    ).toThrow('必须是正整数')
  })
})

describe('Chrome Web Store 审核撤销流程', () => {
  it('没有待审核提交时不调用撤销接口', async () => {
    const calls = []
    const fetchImpl = vi.fn(async (url, init) => {
      calls.push({ url, method: init.method })
      return jsonResponse(statusBody('STAGED'))
    })

    await expect(
      cancelPendingSubmission({
        accessToken,
        publisherId,
        extensionId,
        fetchImpl,
        sleep: vi.fn(),
      }),
    ).resolves.toEqual({
      cancelled: false,
      stateBefore: 'STAGED',
      stateAfter: 'STAGED',
    })
    expect(calls).toEqual([{ url: fetchStatusUrl(), method: 'GET' }])
  })

  it('先撤销待审核提交，确认退出审核后再允许上传', async () => {
    const calls = []
    let statusCall = 0
    const sleep = vi.fn(async () => {})
    const fetchImpl = vi.fn(async (url, init) => {
      calls.push({ url, method: init.method })
      if (url === cancelSubmissionUrl()) return jsonResponse({})
      statusCall += 1
      return jsonResponse(
        statusBody(statusCall === 1 ? PENDING_REVIEW_STATE : 'CANCELLED'),
      )
    })

    await expect(
      cancelPendingSubmission({
        accessToken,
        publisherId,
        extensionId,
        fetchImpl,
        sleep,
        pollAttempts: 3,
        pollIntervalMs: 25,
      }),
    ).resolves.toEqual({
      cancelled: true,
      stateBefore: PENDING_REVIEW_STATE,
      stateAfter: 'CANCELLED',
    })
    expect(calls).toEqual([
      { url: fetchStatusUrl(), method: 'GET' },
      { url: cancelSubmissionUrl(), method: 'POST' },
      { url: fetchStatusUrl(), method: 'GET' },
    ])
    expect(sleep).toHaveBeenCalledWith(25)
  })

  it('撤销接口失败时立即终止，不轮询也不继续上传', async () => {
    const calls = []
    const fetchImpl = vi.fn(async (url, init) => {
      calls.push({ url, method: init.method })
      if (url === cancelSubmissionUrl()) {
        return jsonResponse(
          { error: { message: 'The caller does not have permission' } },
          403,
        )
      }
      return jsonResponse(statusBody(PENDING_REVIEW_STATE))
    })

    await expect(
      cancelPendingSubmission({
        accessToken,
        publisherId,
        extensionId,
        fetchImpl,
        sleep: vi.fn(),
      }),
    ).rejects.toThrow(
      '撤销 Chrome Web Store 待审核提交失败（HTTP 403）：The caller does not have permission',
    )
    expect(calls).toEqual([
      { url: fetchStatusUrl(), method: 'GET' },
      { url: cancelSubmissionUrl(), method: 'POST' },
    ])
  })

  it('撤销后状态迟迟不退出审核时失败关闭', async () => {
    const fetchImpl = vi.fn(async (url) => {
      if (url === cancelSubmissionUrl()) return jsonResponse({})
      return jsonResponse(statusBody(PENDING_REVIEW_STATE))
    })
    const sleep = vi.fn(async () => {})

    await expect(
      cancelPendingSubmission({
        accessToken,
        publisherId,
        extensionId,
        fetchImpl,
        sleep,
        pollAttempts: 2,
        pollIntervalMs: 10,
      }),
    ).rejects.toThrow(
      '撤销后仍有提交处于 PENDING_REVIEW，已等待 2 次，停止上传最新包',
    )
    expect(sleep).toHaveBeenCalledTimes(2)
  })

  it('初始状态查询失败时拒绝继续', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: { message: 'Invalid credentials' } }, 401),
    )

    await expect(
      cancelPendingSubmission({
        accessToken,
        publisherId,
        extensionId,
        fetchImpl,
        sleep: vi.fn(),
      }),
    ).rejects.toThrow(
      '查询 Chrome Web Store 状态失败（HTTP 401）：Invalid credentials',
    )
  })
})
