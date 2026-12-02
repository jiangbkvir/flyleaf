import { isPanelRect, type PanelRect } from '@/lib/ui/panel-drag'
import { STORAGE_KEYS } from '@/lib/storage/storage'
import type { BoardTab } from '@/types'

interface StoredPanelState {
  rect?: PanelRect
  tab?: BoardTab
}

export interface BoardPanelState {
  rect: PanelRect | null
  tab: BoardTab
}

function readRaw(): StoredPanelState {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.boardPanel)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as StoredPanelState
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function readPanelState(): BoardPanelState {
  const raw = readRaw()
  return {
    rect: isPanelRect(raw.rect) ? raw.rect : null,
    tab: raw.tab === 'todos' ? 'todos' : 'memos',
  }
}

export function writePanelState(patch: { rect?: PanelRect; tab?: BoardTab }) {
  if (typeof window === 'undefined') return
  try {
    const current = readRaw()
    const next: StoredPanelState = { ...current, ...patch }
    window.localStorage.setItem(STORAGE_KEYS.boardPanel, JSON.stringify(next))
  } catch {
    // 存储不可用时保持内存状态即可
  }
}
