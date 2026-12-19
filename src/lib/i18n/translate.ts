import type {
  MessageTree,
  PluralForms,
  TranslationParams,
} from './types'

const pluralRulesCache = new Map<string, Intl.PluralRules>()

function pluralRules(locale: string) {
  let rules = pluralRulesCache.get(locale)
  if (!rules) {
    rules = new Intl.PluralRules(locale)
    pluralRulesCache.set(locale, rules)
  }
  return rules
}

function interpolate(template: string, params?: TranslationParams) {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name]
    return value === undefined ? match : String(value)
  })
}

function isPluralForms(value: unknown): value is PluralForms {
  return (
    typeof value === 'object' &&
    value !== null &&
    'other' in value &&
    typeof (value as PluralForms).other === 'string'
  )
}

function readPath(messages: MessageTree, key: string): unknown {
  let current: unknown = messages
  for (const part of key.split('.')) {
    if (typeof current !== 'object' || current === null) return undefined
    current = (current as Record<string, unknown>)[part]
  }
  return current
}

export function translateMessage(
  messages: MessageTree | undefined,
  key: string,
  locale: string,
  params?: TranslationParams,
): string {
  if (!messages) return key
  const value = readPath(messages, key)
  if (typeof value === 'string') return interpolate(value, params)
  if (isPluralForms(value)) {
    const count = Number(params?.count ?? 0)
    const category = pluralRules(locale).select(count)
    const template = value[category] ?? value.other
    return interpolate(template, params)
  }
  return key
}
