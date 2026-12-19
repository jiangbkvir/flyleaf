import type { AdminNote, AdminNoteStyle } from '@/types'
import { translateCurrent } from '@/lib/i18n/current'
import { hashAdminNoteId } from './note-visual'

export const NOTE_COLORS = [
  '#ffe98a',
  '#ffb380',
  '#ff8a8a',
  '#f7a3d6',
  '#c8b6ff',
  '#9ad0ff',
  '#9ee7c8',
  '#d8e16a',
  '#ffffff',
  '#2d2a26',
] as const

export const NOTE_WIDTH = 168
export const NOTE_MIN_HEIGHT = 168
export const NOTE_FONT_SIZE_MIN = 12
export const NOTE_FONT_SIZE_MAX = 32
export const NOTE_FONT_SIZE_DEFAULT = 16
export const NOTE_COLOR_DEFAULT = NOTE_COLORS[0]
export const NOTE_ROTATION_LIMIT = 15
export const NOTE_INK_DARK = '#2d2a26'
export const NOTE_INK_LIGHT = '#fdf6e1'
export const BOARD_FALLBACK_WIDTH = 560
export const BOARD_FALLBACK_HEIGHT = 640

const HEX_COLOR = /^#[0-9a-f]{6}$/i

export interface BoardPoint {
  x: number
  y: number
}

export interface BoardPlacement extends BoardPoint {
  rotation: number
}

export interface BoardPixelPoint {
  left: number
  top: number
}

export interface NoteVisual {
  color: string
  fontSize: number
  rotation: number
}

export function clampNumber(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function isNoteColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR.test(value)
}

export function readableNoteInk(color: string) {
  if (!isNoteColor(color)) return NOTE_INK_DARK
  const red = Number.parseInt(color.slice(1, 3), 16)
  const green = Number.parseInt(color.slice(3, 5), 16)
  const blue = Number.parseInt(color.slice(5, 7), 16)
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255
  return luminance > 0.55 ? NOTE_INK_DARK : NOTE_INK_LIGHT
}

function coordinateOr(value: unknown, fallback: number) {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1
    ? value
    : fallback
}

function legacyColor(noteId: string) {
  const index = hashAdminNoteId(noteId) % NOTE_COLORS.length
  return NOTE_COLORS[index] ?? NOTE_COLOR_DEFAULT
}

function legacyRotation(noteId: string) {
  const hash = hashAdminNoteId(`${noteId}:rotation`)
  return (hash % 6001) / 1000 - 3
}

export function randomNotePlacement(
  random: () => number = Math.random,
): BoardPlacement {
  const x = clampNumber(random(), 0, 1)
  const y = clampNumber(random(), 0, 1)
  const rotation = clampNumber(random() * 6 - 3, -3, 3)
  return { x, y, rotation }
}

export function randomNoteColor(random: () => number = Math.random) {
  const index = Math.floor(
    clampNumber(random(), 0, 0.999999) * NOTE_COLORS.length,
  )
  return NOTE_COLORS[index] ?? NOTE_COLOR_DEFAULT
}

export function resolveNoteVisual(note: AdminNote): NoteVisual {
  const style: AdminNoteStyle | undefined = note.style
  const color = isNoteColor(style?.color)
    ? style.color.toLowerCase()
    : legacyColor(note.id)
  const fontSize =
    typeof style?.fontSize === 'number' &&
    Number.isInteger(style.fontSize) &&
    style.fontSize >= NOTE_FONT_SIZE_MIN &&
    style.fontSize <= NOTE_FONT_SIZE_MAX
      ? style.fontSize
      : NOTE_FONT_SIZE_DEFAULT
  const rotation =
    typeof style?.rotation === 'number' &&
    Number.isFinite(style.rotation) &&
    Math.abs(style.rotation) <= NOTE_ROTATION_LIMIT
      ? style.rotation
      : legacyRotation(note.id)
  return { color, fontSize, rotation }
}

export function resolveNotePoint(
  note: AdminNote,
  fallback: BoardPoint,
): BoardPoint {
  return {
    x: coordinateOr(note.style?.x, fallback.x),
    y: coordinateOr(note.style?.y, fallback.y),
  }
}

export function deriveNoteTitle(
  text: string,
  fallback = translateCurrent('adminNotes.defaultTitle'),
) {
  const firstLine =
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean) ?? ''
  return firstLine.slice(0, 80).trim() || fallback
}

export function noteShowsTitle(
  note: AdminNote,
  fallback = translateCurrent('adminNotes.defaultTitle'),
) {
  const title = note.title.trim()
  return title.length > 0 && title !== deriveNoteTitle(note.body, fallback)
}

export function boardPointToPixels(
  point: BoardPoint,
  width: number,
  height: number,
): BoardPixelPoint {
  const maxX = Math.max(0, width - NOTE_WIDTH)
  const maxY = Math.max(0, height - NOTE_MIN_HEIGHT)
  return {
    left: clampNumber(point.x, 0, 1) * maxX,
    top: clampNumber(point.y, 0, 1) * maxY,
  }
}

export function pixelsToBoardPoint(
  left: number,
  top: number,
  width: number,
  height: number,
): BoardPoint {
  const maxX = Math.max(0, width - NOTE_WIDTH)
  const maxY = Math.max(0, height - NOTE_MIN_HEIGHT)
  return {
    x: maxX > 0 ? clampNumber(left / maxX, 0, 1) : 0,
    y: maxY > 0 ? clampNumber(top / maxY, 0, 1) : 0,
  }
}

export function moveBoardPoint(
  start: BoardPoint,
  deltaX: number,
  deltaY: number,
  width: number,
  height: number,
) {
  const origin = boardPointToPixels(start, width, height)
  const maxX = Math.max(0, width - NOTE_WIDTH)
  const maxY = Math.max(0, height - NOTE_MIN_HEIGHT)
  return pixelsToBoardPoint(
    clampNumber(origin.left + deltaX, 0, maxX),
    clampNumber(origin.top + deltaY, 0, maxY),
    width,
    height,
  )
}
