import { stripTransientUrls } from '@/lib/model/share/share'
import type { CloudProfile, ProfilePayload } from '@/types'
import type { Marker } from './marker'
import { signatureOf } from './signature'
import type { PendingReason } from './types'

export const REMOTE_NEWER_TOLERANCE_MS = 1500

export interface LocalSyncSignatures {
  raw: string
  normalized: string
}

export type SyncDecision =
  | { kind: 'none' }
  | { kind: 'push' }
  | { kind: 'apply-remote'; remote: CloudProfile }
  | { kind: 'prompt'; reason: PendingReason; remote: CloudProfile | null }

export type ConflictDecision =
  | { kind: 'apply-remote'; remote: CloudProfile }
  | { kind: 'prompt'; reason: 'conflict'; remote: CloudProfile }

export function localSyncSignatures(data: ProfilePayload): LocalSyncSignatures {
  return {
    raw: signatureOf(data),
    normalized: signatureOf(stripTransientUrls(data)),
  }
}

export function isRemoteNewer(
  remote: CloudProfile | null,
  marker: Marker,
): boolean {
  return Boolean(remote && remote.meta.updatedAt > marker.syncedAt + REMOTE_NEWER_TOLERANCE_MS)
}

function sameRemoteContent(remote: CloudProfile, local: LocalSyncSignatures): boolean {
  return local.normalized === signatureOf(stripTransientUrls(remote.data))
}

export function decideSyncAfterFetch(
  remote: CloudProfile | null,
  marker: Marker | null,
  local: LocalSyncSignatures,
): SyncDecision {
  if (!marker) {
    return remote
      ? { kind: 'prompt', reason: 'first-login', remote }
      : { kind: 'prompt', reason: 'new-account', remote: null }
  }
  if (!remote) {
    return { kind: 'push' }
  }
  const localClean = local.raw === marker.signature
  if (!isRemoteNewer(remote, marker)) {
    return localClean ? { kind: 'none' } : { kind: 'push' }
  }
  if (localClean || sameRemoteContent(remote, local)) {
    return { kind: 'apply-remote', remote }
  }
  return { kind: 'prompt', reason: 'conflict', remote }
}

export function decideVersionConflict(
  remote: CloudProfile,
  local: LocalSyncSignatures,
  lastSyncedSignature: string,
): ConflictDecision {
  if (local.raw === lastSyncedSignature || sameRemoteContent(remote, local)) {
    return { kind: 'apply-remote', remote }
  }
  return { kind: 'prompt', reason: 'conflict', remote }
}
