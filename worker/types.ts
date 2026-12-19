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
  is_admin?: number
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

export interface AdminNoteRow {
  id: string
  author_user_id: string
  title: string
  body: string
  version: number
  created_at: number
  updated_at: number
  deleted_at: number | null
  style?: string | null
}

export interface AdminUserRow {
  user_id: string
  created_at: number
}
