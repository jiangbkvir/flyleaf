import { appendFileSync } from 'node:fs'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

export const CHROME_WEB_STORE_API_BASE =
  'https://chromewebstore.googleapis.com/v2'
export const PENDING_REVIEW_STATE = 'PENDING_REVIEW'
export const DEFAULT_STATUS_POLL_ATTEMPTS = 12
export const DEFAULT_STATUS_POLL_INTERVAL_MS = 5_000

function normalizeRequired(value, label) {
  const normalized = String(value ?? '').trim()
  if (!normalized) throw new Error(`缺少 ${label}`)
  return normalized
}

function normalizePositiveInteger(value, fallback, label) {
  if (value === undefined || value === null || value === '') return fallback
  const normalized = String(value).trim()
  if (!/^[1-9]\d*$/u.test(normalized)) {
    throw new Error(`${label} 必须是正整数`)
  }
  return Number(normalized)
}

export function submittedReviewState(status) {
  const state = status?.submittedItemRevisionStatus?.state
  return typeof state === 'string' && state ? state : 'NOT_SUBMITTED'
}

export function shouldCancelSubmission(status) {
  return submittedReviewState(status) === PENDING_REVIEW_STATE
}

export function readCancelPendingConfig(env = process.env) {
  return {
    accessToken: normalizeRequired(
      env.CHROME_WEB_STORE_ACCESS_TOKEN,
      '环境变量 CHROME_WEB_STORE_ACCESS_TOKEN',
    ),
    publisherId: normalizeRequired(
      env.CHROME_WEB_STORE_PUBLISHER_ID,
      '环境变量 CHROME_WEB_STORE_PUBLISHER_ID',
    ),
    extensionId: normalizeRequired(
      env.CHROME_WEB_STORE_EXTENSION_ID,
      '环境变量 CHROME_WEB_STORE_EXTENSION_ID',
    ),
    pollAttempts: normalizePositiveInteger(
      env.CHROME_WEB_STORE_CANCEL_POLL_ATTEMPTS,
      DEFAULT_STATUS_POLL_ATTEMPTS,
      'CHROME_WEB_STORE_CANCEL_POLL_ATTEMPTS',
    ),
    pollIntervalMs: normalizePositiveInteger(
      env.CHROME_WEB_STORE_CANCEL_POLL_INTERVAL_MS,
      DEFAULT_STATUS_POLL_INTERVAL_MS,
      'CHROME_WEB_STORE_CANCEL_POLL_INTERVAL_MS',
    ),
  }
}

function itemUrl(apiBase, publisherId, extensionId, action) {
  const base = apiBase.replace(/\/+$/u, '')
  return `${base}/publishers/${encodeURIComponent(publisherId)}/items/${encodeURIComponent(extensionId)}:${action}`
}

async function readResponseBody(response) {
  if (typeof response?.text !== 'function') return null
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return { raw: text.slice(0, 2_000) }
  }
}

function responseErrorDetails(body) {
  const apiMessage = body?.error?.message
  if (typeof apiMessage === 'string' && apiMessage.trim()) {
    return apiMessage.trim()
  }
  if (typeof body?.raw === 'string' && body.raw.trim()) return body.raw.trim()
  return ''
}

async function requestJson({
  accessToken,
  url,
  method = 'GET',
  body,
  fetchImpl,
  actionLabel,
}) {
  const headers = {
    Accept: 'application/json',
    Authorization: `Bearer ${accessToken}`,
  }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const response = await fetchImpl(url, {
    method,
    headers,
    ...(body === undefined ? {} : { body }),
  })
  const responseBody = await readResponseBody(response)
  if (!response.ok) {
    const details = responseErrorDetails(responseBody)
    throw new Error(
      `${actionLabel}失败（HTTP ${response.status}）${details ? `：${details}` : ''}`,
    )
  }
  return responseBody ?? {}
}

export async function fetchItemStatus({
  accessToken,
  publisherId,
  extensionId,
  apiBase = CHROME_WEB_STORE_API_BASE,
  fetchImpl = fetch,
}) {
  return requestJson({
    accessToken,
    url: itemUrl(apiBase, publisherId, extensionId, 'fetchStatus'),
    fetchImpl,
    actionLabel: '查询 Chrome Web Store 状态',
  })
}

export async function cancelSubmission({
  accessToken,
  publisherId,
  extensionId,
  apiBase = CHROME_WEB_STORE_API_BASE,
  fetchImpl = fetch,
}) {
  return requestJson({
    accessToken,
    url: itemUrl(apiBase, publisherId, extensionId, 'cancelSubmission'),
    method: 'POST',
    body: '{}',
    fetchImpl,
    actionLabel: '撤销 Chrome Web Store 待审核提交',
  })
}

export async function waitForPendingReviewToClear({
  accessToken,
  publisherId,
  extensionId,
  pollAttempts = DEFAULT_STATUS_POLL_ATTEMPTS,
  pollIntervalMs = DEFAULT_STATUS_POLL_INTERVAL_MS,
  sleep = delay,
  apiBase = CHROME_WEB_STORE_API_BASE,
  fetchImpl = fetch,
}) {
  for (let attempt = 1; attempt <= pollAttempts; attempt += 1) {
    await sleep(pollIntervalMs)
    const status = await fetchItemStatus({
      accessToken,
      publisherId,
      extensionId,
      apiBase,
      fetchImpl,
    })
    if (!shouldCancelSubmission(status)) return submittedReviewState(status)
  }
  throw new Error(
    `撤销后仍有提交处于 ${PENDING_REVIEW_STATE}，已等待 ${pollAttempts} 次，停止上传最新包`,
  )
}

export async function cancelPendingSubmission({
  accessToken,
  publisherId,
  extensionId,
  pollAttempts = DEFAULT_STATUS_POLL_ATTEMPTS,
  pollIntervalMs = DEFAULT_STATUS_POLL_INTERVAL_MS,
  sleep = delay,
  apiBase = CHROME_WEB_STORE_API_BASE,
  fetchImpl = fetch,
}) {
  const status = await fetchItemStatus({
    accessToken,
    publisherId,
    extensionId,
    apiBase,
    fetchImpl,
  })
  const stateBefore = submittedReviewState(status)
  if (!shouldCancelSubmission(status)) {
    return { cancelled: false, stateBefore, stateAfter: stateBefore }
  }

  await cancelSubmission({
    accessToken,
    publisherId,
    extensionId,
    apiBase,
    fetchImpl,
  })
  const stateAfter = await waitForPendingReviewToClear({
    accessToken,
    publisherId,
    extensionId,
    pollAttempts,
    pollIntervalMs,
    sleep,
    apiBase,
    fetchImpl,
  })
  return { cancelled: true, stateBefore, stateAfter }
}

function appendCancellationSummary(result) {
  const summaryFile = process.env.GITHUB_STEP_SUMMARY
  if (!summaryFile || !result.cancelled) return
  appendFileSync(
    summaryFile,
    [
      '### 已撤销旧的 Chrome Web Store 审核',
      '',
      `- 撤销前状态：\`${result.stateBefore}\``,
      `- 撤销后状态：\`${result.stateAfter}\``,
      '- 旧提交已退出审核，后续步骤将上传并提交本次最新扩展包。',
      '',
    ].join('\n'),
  )
}

async function main() {
  const result = await cancelPendingSubmission(readCancelPendingConfig())
  if (result.cancelled) {
    console.log(
      `已撤销旧的 Chrome Web Store 待审核提交：${result.stateBefore} → ${result.stateAfter}`,
    )
  } else {
    console.log(
      `Chrome Web Store 当前没有待审核提交（状态：${result.stateBefore}），继续上传最新包。`,
    )
  }
  appendCancellationSummary(result)
}

const entry = process.argv[1]
  ? fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
  : false
if (entry) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  })
}
