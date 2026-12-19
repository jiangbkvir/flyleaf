import { translateCurrentWidgetMessage } from '@/lib/i18n/current'
import { LocalizedError, localizedErrorMessage } from '@/lib/i18n/errors'
import { ensureExtensionHostPermission } from '@/lib/platform/extension-permissions'
import { fetchSixtyJson, sixtyEndpoint } from './sixty'

export type IpLookupLanguage = 'zh-CN' | 'en' | 'ja'

export interface IpDetails {
  ip: string
  type: string
  continent: string
  country: string
  region: string
  city: string
  postal: string
  latitude: number | null
  longitude: number | null
  timezone: string
  asn: number | null
  org: string
  isp: string
}

export interface CurrentIpDetails {
  ip: string
  details: IpDetails | null
  detailError?: string
}

type IpTranslateKey =
  | 'errors.invalidCurrentIp'
  | 'errors.missingCurrentIp'
  | 'errors.invalidCurrentIpData'
  | 'errors.lookupFailed'
  | 'errors.invalidDetailIp'
  | 'errors.invalidIp'
  | 'errors.http'

type IpTranslate = (
  key: IpTranslateKey,
  params?: Record<string, string | number | undefined>,
) => string

function ipErrorMessage(
  translate: IpTranslate | undefined,
  key: IpTranslateKey,
  params?: Record<string, string | number | undefined>,
): string {
  return (
    translate?.(key, params) ??
    translateCurrentWidgetMessage('ip-lookup', key, params)
  )
}

const IPV4_PART = /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/
const IPV6_PART = /^[0-9a-f]{1,4}$/i

function cleanInput(value: string): string {
  return value.trim().replace(/^\[(.*)]$/, '$1')
}

function isIpv4(value: string): boolean {
  const parts = value.split('.')
  return parts.length === 4 && parts.every((part) => IPV4_PART.test(part))
}

function ipv6GroupCount(value: string): number | null {
  if (!value.includes(':')) return null

  const doubleColon = value.indexOf('::')
  const hasCompression = doubleColon >= 0
  if (hasCompression && doubleColon !== value.lastIndexOf('::')) return null

  const leftText = hasCompression ? value.slice(0, doubleColon) : value
  const rightText = hasCompression ? value.slice(doubleColon + 2) : ''
  const left = leftText ? leftText.split(':') : []
  const right = rightText ? rightText.split(':') : []
  const groups = [...left, ...right]

  if (groups.some((group) => !group)) return null

  const last = groups[groups.length - 1]
  let ipv4Groups = 0
  if (last?.includes('.')) {
    if (!isIpv4(last)) return null
    groups.pop()
    ipv4Groups = 2
  }

  if (groups.some((group) => !IPV6_PART.test(group))) return null
  const count = groups.length + ipv4Groups
  if (hasCompression) return count < 8 ? count : null
  return count === 8 ? count : null
}

function isIpv6(value: string): boolean {
  return ipv6GroupCount(value) !== null
}

export function normalizeIpInput(value: string): string {
  return cleanInput(value)
}

export function isValidIp(value: string): boolean {
  const normalized = normalizeIpInput(value)
  return isIpv4(normalized) || isIpv6(normalized)
}

export function ipLookupLanguage(locale: string): IpLookupLanguage {
  if (locale === 'en-US') return 'en'
  if (locale === 'ja-JP') return 'ja'
  return 'zh-CN'
}

export function currentIpEndpoint(api: string | undefined): string {
  return sixtyEndpoint(api, '/v2/ip')
}

export function ipWhoEndpoint(ip: string, locale: string): string {
  return `https://ipwho.is/${normalizeIpInput(ip)}?lang=${ipLookupLanguage(locale)}`
}

export function normalizeCurrentIp(
  input: unknown,
  translate?: IpTranslate,
): string {
  if (typeof input === 'string') {
    const value = normalizeIpInput(input)
    if (isValidIp(value)) return value
    throw new LocalizedError(
      ipErrorMessage(translate, 'errors.invalidCurrentIp'),
    )
  }

  if (!input || typeof input !== 'object') {
    throw new LocalizedError(
      ipErrorMessage(translate, 'errors.missingCurrentIp'),
    )
  }

  const root = input as Record<string, unknown>
  const source =
    root.data && typeof root.data === 'object'
      ? (root.data as Record<string, unknown>)
      : root
  const value = source.ip
  if (typeof value !== 'string' || !isValidIp(value)) {
    throw new LocalizedError(
      ipErrorMessage(translate, 'errors.invalidCurrentIpData'),
    )
  }
  return normalizeIpInput(value)
}

function recordOf(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {}
}

function textOf(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function numberOf(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

export function normalizeIpDetails(
  input: unknown,
  translate?: IpTranslate,
): IpDetails {
  const source = recordOf(input)
  if (source.success === false) {
    throw new LocalizedError(
      ipErrorMessage(translate, 'errors.lookupFailed'),
    )
  }

  const ip = textOf(source.ip)
  if (!isValidIp(ip)) {
    throw new LocalizedError(
      ipErrorMessage(translate, 'errors.invalidDetailIp'),
    )
  }

  const connection = recordOf(source.connection)
  const timezone = recordOf(source.timezone)
  return {
    ip: normalizeIpInput(ip),
    type: textOf(source.type, 'IP'),
    continent: textOf(source.continent),
    country: textOf(source.country),
    region: textOf(source.region),
    city: textOf(source.city),
    postal: textOf(source.postal),
    latitude: numberOf(source.latitude),
    longitude: numberOf(source.longitude),
    timezone: textOf(timezone.id ?? source.timezone),
    asn: numberOf(connection.asn),
    org: textOf(connection.org) || textOf(connection.isp),
    isp: textOf(connection.isp),
  }
}

async function fetchJson(
  url: string,
  timeoutMs = 15000,
  translate?: IpTranslate,
): Promise<unknown> {
  await ensureExtensionHostPermission(url)
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) {
      throw new LocalizedError(
        ipErrorMessage(translate, 'errors.http', { status: response.status }),
      )
    }
    return response.json()
  } finally {
    window.clearTimeout(timer)
  }
}

export async function fetchCurrentIp(
  api: string | undefined,
  translate?: IpTranslate,
): Promise<string> {
  const payload = await fetchSixtyJson<unknown>(currentIpEndpoint(api))
  return normalizeCurrentIp(payload, translate)
}

export async function fetchIpDetails(
  ip: string,
  locale: string,
  translate?: IpTranslate,
): Promise<IpDetails> {
  if (!isValidIp(ip)) {
    throw new LocalizedError(ipErrorMessage(translate, 'errors.invalidIp'))
  }
  const payload = await fetchJson(ipWhoEndpoint(ip, locale), undefined, translate)
  return normalizeIpDetails(payload, translate)
}

export async function fetchCurrentIpDetails(
  api: string | undefined,
  locale: string,
  translate?: IpTranslate,
): Promise<CurrentIpDetails> {
  const ip = await fetchCurrentIp(api, translate)
  try {
    return { ip, details: await fetchIpDetails(ip, locale, translate) }
  } catch (error) {
    return {
      ip,
      details: null,
      detailError: localizedErrorMessage(
        error,
        ipErrorMessage(translate, 'errors.lookupFailed'),
      ),
    }
  }
}
