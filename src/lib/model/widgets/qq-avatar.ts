const FULL_WIDTH_DIGIT = /[０-９]/g

export const QQ_AVATAR_SIZES = [40, 100, 140, 640] as const

export type QqAvatarSize = (typeof QQ_AVATAR_SIZES)[number]

export function normalizeQq(value: string): string {
  return value
    .replace(FULL_WIDTH_DIGIT, (digit) =>
      String.fromCharCode(digit.charCodeAt(0) - 0xfee0),
    )
    .replace(/\D/g, '')
    .slice(0, 12)
}

export function isValidQq(value: string): boolean {
  return /^[1-9]\d{4,11}$/.test(normalizeQq(value))
}

export function qqAvatarUrl(qq: string, size: QqAvatarSize = 640): string {
  return `https://q1.qlogo.cn/g?b=qq&nk=${normalizeQq(qq)}&s=${size}`
}

export function qqAvatarFallbackUrl(
  qq: string,
  size: QqAvatarSize = 640,
): string {
  return `https://q.qlogo.cn/headimg_dl?dst_uin=${normalizeQq(qq)}&spec=${size}&img_type=jpg`
}
