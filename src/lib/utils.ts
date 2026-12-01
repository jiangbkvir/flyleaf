import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function createId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}

export function formatFileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`
}

export function hostnameOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

export function normalizeUrl(input: string) {
  const value = input.trim()
  if (!value) return ''
  if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(value)) return value
  return `https://${value}`
}

export function parseDirectUrl(input: string) {
  const value = input.trim()
  if (!value || /\s/.test(value)) return null
  if (!/^(https?:\/\/|localhost(?::\d+)?(?:\/|$)|(\d{1,3}\.){3}\d{1,3}(?::\d+)?(?:\/|$))/i.test(value)) {
    if (!/^[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/i.test(value)) return null
  }
  const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`
  try {
    const url = new URL(candidate)
    if (!url.hostname) return null
    if (
      url.hostname === 'localhost' ||
      /^(\d{1,3}\.){3}\d{1,3}$/.test(url.hostname) ||
      /\.[a-z]{2,}$/i.test(url.hostname)
    ) {
      return candidate
    }
    return null
  } catch {
    return null
  }
}

export function hashString(input: string) {
  let hash = 0
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(index)
    hash |= 0
  }
  return Math.abs(hash)
}

export function initialsOf(name: string) {
  const trimmed = name.trim()
  if (!trimmed) return '·'
  if (/^[\u4e00-\u9fa5]/.test(trimmed)) return trimmed.slice(0, 1)
  const words = trimmed.split(/\s+/)
  if (words.length > 1) {
    return words
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase()
  }
  return trimmed.slice(0, 2).toUpperCase()
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export function todayStamp() {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`
}
