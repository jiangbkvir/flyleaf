export type WorkerLocale = 'zh-CN' | 'zh-TW' | 'en-US' | 'ja-JP'

const DEFAULT_LOCALE: WorkerLocale = 'zh-CN'

const zhCN = {
  'common.unauthorized': '请先登录',
  'common.forbidden': '仅管理员可执行此操作',
  'common.rateLimited': '操作过于频繁，请稍后再试',
  'common.originMismatch': '请求来源不合法',
  'common.extensionAuthorizationRequired': '扩展请求需要有效授权',
  'common.internalError': '服务器暂时不可用，请稍后重试',
  'auth.invalidEmail': '请输入有效的邮箱地址',
  'auth.passwordLength': '密码需为 8–128 个字符',
  'auth.displayNameTooLong': '昵称最多 32 个字符',
  'auth.turnstileFailed': '人机验证未通过',
  'auth.emailTaken': '该邮箱已注册，请直接登录',
  'auth.missingCredentials': '请输入邮箱与密码',
  'auth.invalidCredentials': '邮箱或密码不正确',
  'auth.extensionNotConfigured': '浏览器扩展尚未配置',
  'auth.extensionRateLimited': '授权尝试过于频繁，请稍后再试',
  'auth.invalidRedirectUri': '扩展回调地址不正确',
  'auth.invalidState': '授权状态不正确',
  'auth.invalidCodeChallenge': '授权校验信息不正确',
  'auth.invalidAuthorizationCode': '授权码无效或已过期',
  'auth.displayNameInvalid': '昵称需为 1–32 个字符',
  'auth.newPasswordLength': '新密码需为 8–128 个字符',
  'auth.wrongPassword': '当前密码不正确',
  'auth.accountChanged': '账户信息已更新，请重新登录后重试',
  'profile.versionConflict': '云端数据已在其他设备更新',
  'profile.cloudMissing': '云端主页不存在，请刷新后重试',
  'profile.syncRequired': '请先完成一次数据同步',
  'profile.invalidPayload': '主页数据格式不正确',
  'profile.tooLarge': '主页数据超过 2MB',
  'profile.invalidSlug': '分享地址需为 3–24 位小写字母、数字或连字符',
  'profile.slugTaken': '这个分享地址已被占用',
  'profile.publicNotFound': '这个主页不存在或未公开',
  'profile.publicUnreadable': '主页数据暂时无法读取',
  'adminNotes.versionConflict': '笔记已在其他设备更新，请刷新后重试',
  'adminNotes.invalidTitle': '标题需为 1–80 个字符',
  'adminNotes.invalidBody': '正文需为 1–4000 个字符',
  'adminNotes.invalidStyle': '便利贴样式格式不正确',
  'adminNotes.invalidVersion': '版本号不正确',
  'adminNotes.invalidUpdate': '请提供要更新的内容',
  'adminNotes.notFound': '笔记不存在',
  'media.invalidUpload': '上传数据不正确',
  'media.missingFile': '请选择要上传的文件',
  'media.unsupportedType': '仅支持图片、MP4 或 WebM 视频',
  'media.imageTooLarge': '图片上限 10MB',
  'media.videoTooLarge': '视频上限 30MB',
  'media.signatureMismatch': '文件内容与媒体类型不匹配',
  'media.quotaExceeded': '媒体空间已用完（每个账号 500MB）',
  'media.notFound': '媒体不存在',
} as const

export type WorkerErrorKey = keyof typeof zhCN

export const WORKER_ERROR_KEYS = Object.freeze(
  Object.keys(zhCN) as WorkerErrorKey[],
)

type WorkerMessages = Record<WorkerErrorKey, string>

const zhTW: WorkerMessages = {
  'common.unauthorized': '請先登入',
  'common.forbidden': '僅管理員可執行此操作',
  'common.rateLimited': '操作過於頻繁，請稍後再試',
  'common.originMismatch': '請求來源不合法',
  'common.extensionAuthorizationRequired': '擴充功能請求需要有效授權',
  'common.internalError': '伺服器暫時無法使用，請稍後再試',
  'auth.invalidEmail': '請輸入有效的電子郵件地址',
  'auth.passwordLength': '密碼需為 8–128 個字元',
  'auth.displayNameTooLong': '暱稱最多 32 個字元',
  'auth.turnstileFailed': '人機驗證未通過',
  'auth.emailTaken': '此電子郵件已註冊，請直接登入',
  'auth.missingCredentials': '請輸入電子郵件與密碼',
  'auth.invalidCredentials': '電子郵件或密碼不正確',
  'auth.extensionNotConfigured': '瀏覽器擴充功能尚未設定',
  'auth.extensionRateLimited': '授權嘗試過於頻繁，請稍後再試',
  'auth.invalidRedirectUri': '擴充功能回呼位址不正確',
  'auth.invalidState': '授權狀態不正確',
  'auth.invalidCodeChallenge': '授權驗證資訊不正確',
  'auth.invalidAuthorizationCode': '授權碼無效或已過期',
  'auth.displayNameInvalid': '暱稱需為 1–32 個字元',
  'auth.newPasswordLength': '新密碼需為 8–128 個字元',
  'auth.wrongPassword': '目前密碼不正確',
  'auth.accountChanged': '帳戶資訊已更新，請重新登入後再試',
  'profile.versionConflict': '雲端資料已在其他裝置更新',
  'profile.cloudMissing': '雲端主頁不存在，請重新整理後再試',
  'profile.syncRequired': '請先完成一次資料同步',
  'profile.invalidPayload': '主頁資料格式不正確',
  'profile.tooLarge': '主頁資料超過 2MB',
  'profile.invalidSlug': '分享網址需為 3–24 位小寫字母、數字或連字號',
  'profile.slugTaken': '這個分享網址已被使用',
  'profile.publicNotFound': '這個主頁不存在或未公開',
  'profile.publicUnreadable': '主頁資料暫時無法讀取',
  'adminNotes.versionConflict': '筆記已在其他裝置更新，請重新整理後再試',
  'adminNotes.invalidTitle': '標題需為 1–80 個字元',
  'adminNotes.invalidBody': '正文需為 1–4000 個字元',
  'adminNotes.invalidStyle': '便利貼樣式格式不正確',
  'adminNotes.invalidVersion': '版本號不正確',
  'adminNotes.invalidUpdate': '請提供要更新的內容',
  'adminNotes.notFound': '筆記不存在',
  'media.invalidUpload': '上傳資料不正確',
  'media.missingFile': '請選擇要上傳的檔案',
  'media.unsupportedType': '僅支援圖片、MP4 或 WebM 影片',
  'media.imageTooLarge': '圖片上限 10MB',
  'media.videoTooLarge': '影片上限 30MB',
  'media.signatureMismatch': '檔案內容與媒體類型不符',
  'media.quotaExceeded': '媒體空間已用完（每個帳號 500MB）',
  'media.notFound': '媒體不存在',
}

const enUS: WorkerMessages = {
  'common.unauthorized': 'Please sign in first',
  'common.forbidden': 'Only administrators can perform this action',
  'common.rateLimited': 'Too many attempts. Please try again later.',
  'common.originMismatch': 'Invalid request origin',
  'common.extensionAuthorizationRequired':
    'Extension requests require valid authorization',
  'common.internalError':
    'The server is temporarily unavailable. Please try again later.',
  'auth.invalidEmail': 'Enter a valid email address',
  'auth.passwordLength': 'Password must be 8–128 characters',
  'auth.displayNameTooLong': 'Display name must be at most 32 characters',
  'auth.turnstileFailed': 'Human verification failed',
  'auth.emailTaken':
    'This email is already registered. Please sign in instead.',
  'auth.missingCredentials': 'Enter your email and password',
  'auth.invalidCredentials': 'Incorrect email or password',
  'auth.extensionNotConfigured': 'The browser extension is not configured yet',
  'auth.extensionRateLimited':
    'Too many authorization attempts. Please try again later.',
  'auth.invalidRedirectUri': 'Invalid extension redirect URI',
  'auth.invalidState': 'Invalid authorization state',
  'auth.invalidCodeChallenge': 'Invalid authorization challenge',
  'auth.invalidAuthorizationCode':
    'The authorization code is invalid or expired',
  'auth.displayNameInvalid': 'Display name must be 1–32 characters',
  'auth.newPasswordLength': 'New password must be 8–128 characters',
  'auth.wrongPassword': 'Current password is incorrect',
  'auth.accountChanged':
    'Account information changed. Please sign in again and retry.',
  'profile.versionConflict': 'Cloud data was updated on another device',
  'profile.cloudMissing':
    'The cloud homepage does not exist. Please refresh and try again.',
  'profile.syncRequired': 'Sync your data once before continuing',
  'profile.invalidPayload': 'Invalid homepage data format',
  'profile.tooLarge': 'Homepage data exceeds 2 MB',
  'profile.invalidSlug':
    'Share URL must contain 3–24 lowercase letters, numbers, or hyphens',
  'profile.slugTaken': 'This share URL is already taken',
  'profile.publicNotFound':
    'This homepage does not exist or is not public',
  'profile.publicUnreadable': 'Homepage data is temporarily unavailable',
  'adminNotes.versionConflict':
    'This note was updated on another device. Please refresh and try again.',
  'adminNotes.invalidTitle': 'Title must be 1–80 characters',
  'adminNotes.invalidBody': 'Body must be 1–4000 characters',
  'adminNotes.invalidStyle': 'Invalid sticky note style',
  'adminNotes.invalidVersion': 'Invalid version',
  'adminNotes.invalidUpdate': 'Provide content to update',
  'adminNotes.notFound': 'Note not found',
  'media.invalidUpload': 'Invalid upload data',
  'media.missingFile': 'Select a file to upload',
  'media.unsupportedType': 'Only images, MP4, or WebM videos are supported',
  'media.imageTooLarge': 'Images must be 10 MB or smaller',
  'media.videoTooLarge': 'Videos must be 30 MB or smaller',
  'media.signatureMismatch':
    'File content does not match the media type',
  'media.quotaExceeded': 'Media storage is full (500 MB per account)',
  'media.notFound': 'Media not found',
}

const jaJP: WorkerMessages = {
  'common.unauthorized': '先にログインしてください',
  'common.forbidden': 'この操作は管理者のみ実行できます',
  'common.rateLimited':
    '試行回数が多すぎます。しばらくしてから再試行してください',
  'common.originMismatch': 'リクエスト元が不正です',
  'common.extensionAuthorizationRequired':
    '拡張機能のリクエストには有効な認証が必要です',
  'common.internalError':
    'サーバーは一時的に利用できません。しばらくしてから再試行してください',
  'auth.invalidEmail': '有効なメールアドレスを入力してください',
  'auth.passwordLength':
    'パスワードは 8〜128 文字で入力してください',
  'auth.displayNameTooLong':
    'ニックネームは 32 文字以内で入力してください',
  'auth.turnstileFailed': '人間認証に失敗しました',
  'auth.emailTaken':
    'このメールアドレスは登録済みです。ログインしてください',
  'auth.missingCredentials':
    'メールアドレスとパスワードを入力してください',
  'auth.invalidCredentials':
    'メールアドレスまたはパスワードが正しくありません',
  'auth.extensionNotConfigured':
    'ブラウザ拡張機能が設定されていません',
  'auth.extensionRateLimited':
    '認証の試行回数が多すぎます。しばらくしてから再試行してください',
  'auth.invalidRedirectUri':
    '拡張機能のコールバック URL が正しくありません',
  'auth.invalidState': '認証状態が正しくありません',
  'auth.invalidCodeChallenge': '認証チャレンジが正しくありません',
  'auth.invalidAuthorizationCode':
    '認証コードが無効か、有効期限が切れています',
  'auth.displayNameInvalid':
    'ニックネームは 1〜32 文字で入力してください',
  'auth.newPasswordLength':
    '新しいパスワードは 8〜128 文字で入力してください',
  'auth.wrongPassword': '現在のパスワードが正しくありません',
  'auth.accountChanged':
    'アカウント情報が更新されました。再度ログインしてください',
  'profile.versionConflict': 'クラウドデータが別の端末で更新されました',
  'profile.cloudMissing':
    'クラウドホームページが存在しません。更新してから再試行してください',
  'profile.syncRequired': '先にデータを一度同期してください',
  'profile.invalidPayload':
    'ホームページデータの形式が正しくありません',
  'profile.tooLarge': 'ホームページデータが 2MB を超えています',
  'profile.invalidSlug':
    '共有 URL は 3〜24 文字の小文字英数字またはハイフンで入力してください',
  'profile.slugTaken': 'この共有 URL は既に使用されています',
  'profile.publicNotFound':
    'このホームページは存在しないか、公開されていません',
  'profile.publicUnreadable':
    'ホームページデータを一時的に読み取れません',
  'adminNotes.versionConflict':
    'このメモは別の端末で更新されました。更新してから再試行してください',
  'adminNotes.invalidTitle':
    'タイトルは 1〜80 文字で入力してください',
  'adminNotes.invalidBody':
    '本文は 1〜4000 文字で入力してください',
  'adminNotes.invalidStyle': '付箋のスタイル形式が正しくありません',
  'adminNotes.invalidVersion': 'バージョン番号が正しくありません',
  'adminNotes.invalidUpdate': '更新する内容を指定してください',
  'adminNotes.notFound': 'メモが見つかりません',
  'media.invalidUpload': 'アップロードデータが正しくありません',
  'media.missingFile': 'アップロードするファイルを選択してください',
  'media.unsupportedType': '画像、MP4、WebM 動画のみ対応しています',
  'media.imageTooLarge': '画像は 10MB 以下にしてください',
  'media.videoTooLarge': '動画は 30MB 以下にしてください',
  'media.signatureMismatch':
    'ファイルの内容とメディアタイプが一致しません',
  'media.quotaExceeded':
    'メディア容量がいっぱいです（アカウントごとに 500MB）',
  'media.notFound': 'メディアが見つかりません',
}

const catalogs: Record<WorkerLocale, WorkerMessages> = {
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  'en-US': enUS,
  'ja-JP': jaJP,
}

interface LanguageRange {
  tag: string
  quality: number
  index: number
}

interface WorkerRequest {
  headers: {
    get(name: string): string | null
  }
}

const LANGUAGE_TAG = /^[a-z]{1,8}(?:[-_][a-z0-9]{1,8})*$/i
const QUALITY_VALUE = /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/

function parseLanguageRange(value: string, index: number): LanguageRange | null {
  const parts = value.split(';')
  const tag = parts.shift()?.trim() ?? ''
  if (tag !== '*' && !LANGUAGE_TAG.test(tag)) return null

  let quality = 1
  let hasQuality = false
  for (const part of parts) {
    const separator = part.indexOf('=')
    if (separator < 0) return null
    const name = part.slice(0, separator).trim().toLowerCase()
    const rawQuality = part.slice(separator + 1).trim()
    if (name !== 'q') continue
    if (hasQuality || !QUALITY_VALUE.test(rawQuality)) return null
    hasQuality = true
    quality = Number(rawQuality)
  }
  if (quality <= 0 || quality > 1) return null
  return { tag, quality, index }
}

function matchWorkerLocale(tag: string): WorkerLocale | null {
  const normalized = tag.replace(/_/g, '-').toLowerCase()
  if (normalized === '*') return DEFAULT_LOCALE
  if (
    normalized === 'zh-tw' ||
    normalized === 'zh-hk' ||
    normalized === 'zh-mo' ||
    normalized.startsWith('zh-hant')
  ) {
    return 'zh-TW'
  }
  if (
    normalized === 'zh' ||
    normalized === 'zh-cn' ||
    normalized === 'zh-sg' ||
    normalized.startsWith('zh-hans') ||
    normalized.startsWith('zh-')
  ) {
    return 'zh-CN'
  }
  if (normalized === 'ja' || normalized.startsWith('ja-')) return 'ja-JP'
  if (normalized === 'en' || normalized.startsWith('en-')) return 'en-US'
  return null
}

export function parseAcceptLanguage(
  header: string | null | undefined,
): WorkerLocale {
  if (!header?.trim()) return DEFAULT_LOCALE
  const ranges = header
    .split(',')
    .map(parseLanguageRange)
    .filter((range): range is LanguageRange => range !== null)
    .sort((left, right) => right.quality - left.quality || left.index - right.index)

  for (const range of ranges) {
    const locale = matchWorkerLocale(range.tag)
    if (locale) return locale
  }
  return DEFAULT_LOCALE
}

export function resolveWorkerLocale(request: WorkerRequest): WorkerLocale {
  return parseAcceptLanguage(request.headers.get('accept-language'))
}

function interpolate(
  template: string,
  params?: Record<string, string | number | undefined>,
) {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name]
    return value === undefined ? match : String(value)
  })
}

export function translateWorkerError(
  request: WorkerRequest,
  key: WorkerErrorKey,
  params?: Record<string, string | number | undefined>,
) {
  const locale = resolveWorkerLocale(request)
  const template = catalogs[locale][key] ?? zhCN[key]
  return interpolate(template, params)
}
