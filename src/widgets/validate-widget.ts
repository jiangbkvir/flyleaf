import {
  WIDGET_CATEGORY_ORDER,
  type WidgetCategory,
  type WidgetDefinition,
} from './types'

const KEBAB_CASE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isComponentLike(value: unknown): boolean {
  return typeof value === 'function' || isRecord(value)
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

function isWidgetCategory(value: unknown): value is WidgetCategory {
  return WIDGET_CATEGORY_ORDER.some((category) => category === value)
}

function targetOf(definition: Record<string, unknown>, source?: string): string {
  const id = typeof definition.id === 'string' && definition.id.trim()
    ? definition.id
    : '(unknown)'
  return source ? `${source} (${id})` : id
}

function reject(
  definition: Record<string, unknown>,
  source: string | undefined,
  message: string,
): never {
  throw new Error(`[widget] ${targetOf(definition, source)}: ${message}`)
}

export function validateWidgetDefinition(
  definition: unknown,
  source?: string,
): asserts definition is WidgetDefinition {
  if (!isRecord(definition)) {
    throw new Error('[widget] 小组件定义必须是对象')
  }

  if (typeof definition.id !== 'string' || !KEBAB_CASE_ID.test(definition.id)) {
    reject(
      definition,
      source,
      'id 必须为 kebab-case（仅含小写字母、数字和连字符，且不能以连字符开头/结尾或出现连续连字符）',
    )
  }

  if ('title' in definition || 'description' in definition) {
    reject(
      definition,
      source,
      '不得在配置中硬编码 title 或 description，请改用组件自己的 i18n 语言包',
    )
  }

  if (!isRecord(definition.size)) {
    reject(definition, source, 'size 必须是包含 w、h 的对象')
  }

  const width = definition.size.w
  if (!isPositiveInteger(width)) {
    reject(definition, source, 'size.w 必须是有限正整数')
  }

  const height = definition.size.h
  if (!isPositiveInteger(height)) {
    reject(definition, source, 'size.h 必须是有限正整数')
  }

  const maxRows = definition.maxRows
  if (!isPositiveInteger(maxRows)) {
    reject(definition, source, 'maxRows 必须是有限正整数')
  }
  if (maxRows < height) {
    reject(
      definition,
      source,
      `maxRows (${maxRows}) 不能小于 size.h (${height})`,
    )
  }

  if (
    definition.category !== undefined &&
    !isWidgetCategory(definition.category)
  ) {
    reject(
      definition,
      source,
      `category 必须是以下分类之一: ${WIDGET_CATEGORY_ORDER.join(', ')}`,
    )
  }

  if (
    definition.order !== undefined &&
    (typeof definition.order !== 'number' ||
      !Number.isFinite(definition.order))
  ) {
    reject(definition, source, 'order 必须是有限数字')
  }

  if (
    definition.version !== undefined &&
    !isPositiveInteger(definition.version)
  ) {
    reject(definition, source, 'version 必须是正整数')
  }

  if (!isComponentLike(definition.icon)) {
    reject(definition, source, 'icon 必须存在且为可渲染组件')
  }

  if (!isComponentLike(definition.Body)) {
    reject(definition, source, 'Body 必须存在且为可渲染组件')
  }

  if (
    definition.Settings !== undefined &&
    !isComponentLike(definition.Settings)
  ) {
    reject(definition, source, 'Settings 必须是可渲染组件类型（function/object）')
  }

  if (
    definition.autoAdd !== undefined &&
    typeof definition.autoAdd !== 'boolean'
  ) {
    reject(definition, source, 'autoAdd 必须是 boolean')
  }

  if (
    definition.fillHeight !== undefined &&
    typeof definition.fillHeight !== 'boolean'
  ) {
    reject(definition, source, 'fillHeight 必须是 boolean')
  }

  if (
    definition.fullscreenPresentation !== undefined &&
    definition.fullscreenPresentation !== 'card' &&
    definition.fullscreenPresentation !== 'immersive'
  ) {
    reject(
      definition,
      source,
      "fullscreenPresentation 必须是 'card' 或 'immersive'",
    )
  }
}
