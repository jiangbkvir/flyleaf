import { ApiError } from '@/lib/api/cloud'
import type { ProfileMeta, ProfilePayload } from '@/types'

export interface ConflictProfile {
  meta: ProfileMeta
  data: ProfilePayload
}

export function conflictProfileFromError(error: unknown): ConflictProfile | null {
  if (!(error instanceof ApiError) || error.status !== 409) return null
  const conflict = (error.payload as {
    profile?: ConflictProfile
  } | null)?.profile
  if (!conflict?.meta || !conflict.data) return null
  return conflict
}
