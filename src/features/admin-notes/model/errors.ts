import { ApiError } from '@/lib/api/cloud'
import type { I18nRuntime } from '@/lib/i18n'

export function isAdminNotesPermissionError(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.status === 403)
}

export function isAdminNotesConflict(error: unknown) {
  return error instanceof ApiError && error.status === 409
}

export function isAdminNotesNotFound(error: unknown) {
  return error instanceof ApiError && error.status === 404
}

export function adminNotesErrorMessage(
  error: unknown,
  fallback: string,
  t: I18nRuntime['t'],
) {
  if (!(error instanceof ApiError)) {
    return error instanceof Error ? error.message : fallback
  }
  if (error.status === 0) return t('adminNotes.errors.network')
  if (error.status === 401) return t('adminNotes.errors.unauthorized')
  if (error.status === 403) return t('adminNotes.errors.forbidden')
  if (error.status === 404) return t('adminNotes.errors.notFound')
  if (error.status === 409) return t('adminNotes.errors.conflict')
  if (error.status === 429) return t('adminNotes.errors.rateLimited')
  return error.message || fallback
}
