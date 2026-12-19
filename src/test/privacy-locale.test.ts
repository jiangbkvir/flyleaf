import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

const html = readFileSync(join(process.cwd(), 'public/privacy.html'), 'utf8')
const source = readFileSync(
  join(process.cwd(), 'public/privacy-locale.js'),
  'utf8',
)

const LOCALES = ['zh-CN', 'zh-TW', 'en-US', 'ja-JP'] as const

function keysOf(attribute: string) {
  return [
    ...new Set(
      [...html.matchAll(new RegExp(`${attribute}="([^"]+)"`, 'g'))].map(
        (match) => match[1],
      ),
    ),
  ]
}

interface FakeElement {
  attributes: Map<string, string>
  textContent: string
  getAttribute: (name: string) => string | null
  setAttribute: (name: string, value: string) => void
  addEventListener: (event: string, listener: () => void) => void
  click: () => void
}

function fakeElement(attributes: Record<string, string> = {}): FakeElement {
  const values = new Map(Object.entries(attributes))
  const listeners = new Map<string, () => void>()
  return {
    attributes: values,
    textContent: '',
    getAttribute: (name) => values.get(name) ?? null,
    setAttribute: (name, value) => {
      values.set(name, value)
    },
    addEventListener: (event, listener) => {
      listeners.set(event, listener)
    },
    click: () => listeners.get('click')?.(),
  }
}

function runPrivacyLocale() {
  const textKeys = keysOf('data-i18n')
  const ariaKeys = keysOf('data-i18n-aria-label')
  const contentKeys = keysOf('data-i18n-content')

  expect(textKeys.length).toBeGreaterThan(10)
  expect(ariaKeys.length).toBeGreaterThan(0)
  expect(contentKeys.length).toBeGreaterThan(0)

  const textElements = textKeys.map((key) =>
    fakeElement({ 'data-i18n': key }),
  )
  const ariaElements = ariaKeys.map((key) =>
    fakeElement({ 'data-i18n-aria-label': key }),
  )
  const contentElements = contentKeys.map((key) =>
    fakeElement({ 'data-i18n-content': key }),
  )
  const buttons = LOCALES.map((locale) =>
    fakeElement({ 'data-locale': locale }),
  )

  const document = {
    documentElement: { lang: '' },
    title: '',
    querySelectorAll: vi.fn((selector: string) => {
      if (selector === '[data-i18n]') return textElements
      if (selector === '[data-i18n-aria-label]') return ariaElements
      if (selector === '[data-i18n-content]') return contentElements
      if (selector === '[data-locale]') return buttons
      return []
    }),
  }
  const storage = {
    getItem: vi.fn(() => 'zh-CN'),
    setItem: vi.fn(),
  }

  new Function(
    'window',
    'document',
    'navigator',
    'localStorage',
    source,
  )(
    { location: { pathname: '/privacy.html' } },
    document,
    { language: 'zh-CN', languages: ['zh-CN'] },
    storage,
  )

  return {
    document,
    buttons,
    textElements,
    ariaElements,
    contentElements,
  }
}

describe('隐私页多语言脚本', () => {
  it('静态文案、无障碍标签与 meta 描述都声明了 i18n 键', () => {
    expect(keysOf('data-i18n')).toContain('customApi')
    expect(keysOf('data-i18n-aria-label')).toEqual(['localeLabel'])
    expect(keysOf('data-i18n-content')).toEqual(['metaDescription'])
  })

  it('四种语言逐一切换后应用全部文案', () => {
    const {
      document,
      buttons,
      textElements,
      ariaElements,
      contentElements,
    } = runPrivacyLocale()

    for (const [index, locale] of LOCALES.entries()) {
      buttons[index].click()

      expect(document.documentElement.lang, locale).toBe(locale)
      expect(document.title.trim(), locale).toBeTruthy()
      for (const element of textElements) {
        expect(element.textContent.trim(), locale).toBeTruthy()
        expect(element.textContent, locale).not.toBe(
          element.getAttribute('data-i18n'),
        )
      }
      for (const element of ariaElements) {
        expect(element.getAttribute('aria-label')?.trim(), locale).toBeTruthy()
      }
      for (const element of contentElements) {
        expect(element.getAttribute('content')?.trim(), locale).toBeTruthy()
      }
      expect(buttons[index].getAttribute('aria-pressed'), locale).toBe('true')
    }
  })
})
