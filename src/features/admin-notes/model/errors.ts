import { ApiError } from '@/lib/api/cloud'

export function isAdminNotesPermissionError(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.status === 403)
}

export function isAdminNotesConflict(error: unknown) {
  return error instanceof ApiError && error.status === 409
}

export function adminNotesErrorMessage(error: unknown, fallback: string) {
  if (!(error instanceof ApiError)) {
    return error instanceof Error ? error.message : fallback
  }
  if (error.status === 0) return '网络不可用，请检查连接后重试'
  if (error.status === 401) return '登录状态已失效，请重新登录后再管理留言'
  if (error.status === 403) return '当前账户没有管理员权限，留言板已切换为只读'
  if (error.status === 404) return '这条留言不存在或已被删除'
  if (error.status === 409) return '留言已在其他设备更新，请刷新后重试'
  if (error.status === 429) return '操作过于频繁，请稍后再试'
  return error.message || fallback
}
