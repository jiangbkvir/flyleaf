import type {
  BoardData,
  SearchEngine,
  Settings,
  SiteData,
  ToolsData,
} from '../src/types'

export interface Env {
  DB: D1Database
  MEDIA: R2Bucket
  ASSETS: Fetcher
  TURNSTILE_SECRET?: string
  CHROME_EXTENSION_ID?: string
}

export interface ProfilePayload {
  settings: Settings
  sites: SiteData
  engines: SearchEngine[]
  board?: BoardData
  tools?: ToolsData
}

export interface UserRow {
  id: string
  email: string
  display_name: string
  password_hash: string
  created_at: number
}

export interface SessionRow {
  id: string
  user_id: string
  expires_at: number
}

export interface ProfileRow {
  user_id: string
  slug: string
  is_public: number
  version: number
  data: string
  updated_at: number
}

export interface MediaRow {
  id: string
  user_id: string
  name: string
  type: string
  size: number
  r2_key: string
  created_at: number
}
