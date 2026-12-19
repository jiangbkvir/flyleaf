import { translateCurrentWidgetMessage } from '@/lib/i18n/current'
import { LocalizedError } from '@/lib/i18n/errors'

export const PHONE_DAT_INDEX_OFFSET = 4
export const PHONE_DAT_RECORD_BYTES = 9
export const PHONE_INDEX_DIGITS = 7

export type PhoneCarrierCode = 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface PhoneLookupResult {
  phone: string
  carrier: PhoneCarrierCode
  province: string
  city: string
  zipCode: string
  areaCode: string
}

export interface PhoneDatabase {
  entryCount: number
  lookup: (phone: string) => PhoneLookupResult | null
}

type PhoneDatabaseTranslate = (
  key:
    | 'errors.tooShort'
    | 'errors.indexPosition'
    | 'errors.indexLength'
    | 'errors.http',
  params?: Record<string, string | number | undefined>,
) => string

const FULL_WIDTH_DIGIT = /[０-９]/g

function asciiDigits(value: string): string {
  return value.replace(FULL_WIDTH_DIGIT, (digit) =>
    String.fromCharCode(digit.charCodeAt(0) - 0xfee0),
  )
}

export function normalizePhoneInput(value: string): string {
  const input = asciiDigits(value).trim()
  const digits = input.replace(/\D/g, '')
  if (digits.startsWith('0086') && digits.length === 15) {
    return digits.slice(4, 15)
  }
  if (digits.startsWith('86') && digits.length === 13) {
    return digits.slice(2)
  }
  return digits.slice(0, 11)
}

export function isValidChinaMobile(value: string): boolean {
  return /^1[3-9]\d{9}$/.test(normalizePhoneInput(value))
}

export function maskPhone(value: string): string {
  const phone = normalizePhoneInput(value)
  return phone.length === 11
    ? `${phone.slice(0, 3)}****${phone.slice(7)}`
    : phone
}

function carrierCode(value: number): PhoneCarrierCode {
  return value >= 0 && value <= 6 ? (value as PhoneCarrierCode) : 0
}

function recordText(bytes: Uint8Array, start: number, end: number): string {
  let stop = start
  while (stop < end && bytes[stop] !== 0) stop += 1
  return new TextDecoder('utf-8').decode(bytes.subarray(start, stop)).trim()
}

/**
 * phone2region 的 phone.dat 由 UTF-8 文本区和 9 字节索引组成：
 * [7 位号段 int32][记录偏移 int32][运营商 int8]。
 */
export function parsePhoneDatabase(
  input: ArrayBuffer | Uint8Array,
  translate?: PhoneDatabaseTranslate,
): PhoneDatabase {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
  if (bytes.byteLength < 8) {
    throw new LocalizedError(
      translate?.('errors.tooShort') ??
        translateCurrentWidgetMessage('phone-lookup', 'errors.tooShort'),
    )
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const indexOffset = view.getInt32(PHONE_DAT_INDEX_OFFSET, true)
  if (indexOffset < 8 || indexOffset > bytes.byteLength) {
    throw new LocalizedError(
      translate?.('errors.indexPosition') ??
        translateCurrentWidgetMessage(
          'phone-lookup',
          'errors.indexPosition',
        ),
    )
  }

  const indexLength = bytes.byteLength - indexOffset
  if (indexLength <= 0 || indexLength % PHONE_DAT_RECORD_BYTES !== 0) {
    throw new LocalizedError(
      translate?.('errors.indexLength') ??
        translateCurrentWidgetMessage('phone-lookup', 'errors.indexLength'),
    )
  }

  const entryCount = indexLength / PHONE_DAT_RECORD_BYTES
  const recordCache = new Map<
    number,
    Omit<PhoneLookupResult, 'phone' | 'carrier'>
  >()

  function lookup(phone: string): PhoneLookupResult | null {
    const digits = normalizePhoneInput(phone)
    if (digits.length < PHONE_INDEX_DIGITS) return null
    const target = Number(digits.slice(0, PHONE_INDEX_DIGITS))
    if (!Number.isSafeInteger(target)) return null

    let left = 0
    let right = entryCount - 1
    let found = -1
    while (left <= right) {
      const middle = left + Math.floor((right - left) / 2)
      const position = indexOffset + middle * PHONE_DAT_RECORD_BYTES
      const value = view.getInt32(position, true)
      if (value < target) {
        left = middle + 1
      } else if (value > target) {
        right = middle - 1
      } else {
        found = middle
        break
      }
    }

    if (found < 0) return null

    const position = indexOffset + found * PHONE_DAT_RECORD_BYTES
    const recordOffset = view.getInt32(position + 4, true)
    const carrier = carrierCode(view.getInt8(position + 8))
    const cached = recordCache.get(recordOffset)
    if (cached) return { phone: digits, carrier, ...cached }
    if (recordOffset < 8 || recordOffset >= indexOffset) return null

    const raw = recordText(bytes, recordOffset, indexOffset)
    const [province = '', city = '', zipCode = '', areaCode = ''] = raw.split('|')
    const parsed = { province, city, zipCode, areaCode }
    recordCache.set(recordOffset, parsed)
    return { phone: digits, carrier, ...parsed }
  }

  return { entryCount, lookup }
}
