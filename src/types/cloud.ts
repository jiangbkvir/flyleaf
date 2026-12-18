import type { BoardData } from './board'
import type { SearchEngine, SiteData } from './bookmarks'
import type { Settings } from './settings'
import type { ToolsData } from './tools'

export interface BackupFile {
  app: 'flyleaf'
  schemaVersion: 1
  exportedAt: string
  settings: Settings
  sites: SiteData
  engines: SearchEngine[]
  board?: BoardData
  tools?: ToolsData
}

export interface CloudUser {
  id: string
  email: string
  displayName: string
  createdAt: number
  isAdmin: boolean
}

export interface ProfileMeta {
  slug: string
  isPublic: boolean
  version: number
  updatedAt: number
}

export interface ProfilePayload {
  settings: Settings
  sites: SiteData
  engines: SearchEngine[]
  board?: BoardData
  tools?: ToolsData
}

export interface CloudProfile {
  meta: ProfileMeta
  data: ProfilePayload
}

export interface PublicProfile {
  displayName: string
  slug: string
  updatedAt: number
  data: ProfilePayload
}
