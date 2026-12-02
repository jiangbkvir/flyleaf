export interface PanelRect {
  x: number
  y: number
  width: number
  height: number
}

export interface Viewport {
  width: number
  height: number
}

export const PANEL_MIN_WIDTH = 360
export const PANEL_MIN_HEIGHT = 320
export const PANEL_MARGIN = 16
export const PANEL_SNAP_DISTANCE = 14

export function defaultPanelRect(viewport: Viewport): PanelRect {
  const width = Math.max(
    Math.min(720, viewport.width - PANEL_MARGIN * 2),
    Math.min(PANEL_MIN_WIDTH, viewport.width - PANEL_MARGIN * 2),
  )
  const height = Math.max(
    Math.min(560, viewport.height - 160),
    Math.min(PANEL_MIN_HEIGHT, viewport.height - 48),
  )
  const rect = {
    x: viewport.width - width - 32,
    y: 96,
    width,
    height,
  }
  return clampPanelRect(rect, viewport)
}

export function clampPanelRect(rect: PanelRect, viewport: Viewport): PanelRect {
  const maxWidth = Math.max(viewport.width - PANEL_MARGIN * 2, 240)
  const maxHeight = Math.max(viewport.height - PANEL_MARGIN * 2, 220)
  const width = Math.min(Math.max(rect.width, Math.min(PANEL_MIN_WIDTH, maxWidth)), maxWidth)
  const height = Math.min(
    Math.max(rect.height, Math.min(PANEL_MIN_HEIGHT, maxHeight)),
    maxHeight,
  )
  return {
    x: Math.min(Math.max(rect.x, PANEL_MARGIN), Math.max(viewport.width - width - PANEL_MARGIN, PANEL_MARGIN)),
    y: Math.min(Math.max(rect.y, PANEL_MARGIN), Math.max(viewport.height - height - PANEL_MARGIN, PANEL_MARGIN)),
    width,
    height,
  }
}

export function snapPanelRect(
  rect: PanelRect,
  viewport: Viewport,
  distance = PANEL_SNAP_DISTANCE,
): PanelRect {
  const right = viewport.width - rect.width - PANEL_MARGIN
  const bottom = viewport.height - rect.height - PANEL_MARGIN
  let x = rect.x
  let y = rect.y
  if (Math.abs(rect.x - PANEL_MARGIN) <= distance) x = PANEL_MARGIN
  else if (Math.abs(rect.x - right) <= distance) x = right
  if (Math.abs(rect.y - PANEL_MARGIN) <= distance) y = PANEL_MARGIN
  else if (Math.abs(rect.y - bottom) <= distance) y = bottom
  return { ...rect, x, y }
}

export function isPanelRect(value: unknown): value is PanelRect {
  if (!value || typeof value !== 'object') return false
  const rect = value as PanelRect
  return (['x', 'y', 'width', 'height'] as const).every(
    (key) => typeof rect[key] === 'number' && Number.isFinite(rect[key]),
  )
}
