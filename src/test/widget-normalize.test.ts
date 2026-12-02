import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { normalizeWidgetConfig } from '@/widgets/registry'
import type { WidgetDefinition } from '@/widgets/types'

function fakeWidget(
  overrides: Partial<WidgetDefinition> = {},
): WidgetDefinition {
  return {
    id: 'demo',
    title: '示例',
    icon: (() => null) as unknown as WidgetDefinition['icon'],
    size: { w: 4, h: 3 },
    maxRows: 4,
    Body: () => null,
    ...overrides,
  }
}

describe('小组件数据规范化', () => {
  it('未知组件保持原配置不变', () => {
    const config = { type: 'unknown', data: { value: 1 } }
    expect(normalizeWidgetConfig(config)).toBe(config)
  })

  it('为已知组件补上数据版本并保留字段', () => {
    const next = normalizeWidgetConfig({ type: 'weather', data: { city: '上海' } })
    expect(next).toEqual({ type: 'weather', data: { city: '上海' }, v: 1 })
  })

  it('按版本执行迁移后再校验', () => {
    const definition = fakeWidget({
      version: 2,
      migrate: (data) => ({ ...data, city: String(data.city ?? '').trim() }),
      dataSchema: z.object({ city: z.string().min(1) }),
    })
    const next = normalizeWidgetConfig(
      { type: 'demo', data: { city: ' 北京 ' }, v: 1 },
      definition,
    )
    expect(next).toEqual({ type: 'demo', data: { city: '北京' }, v: 2 })
  })

  it('非法数据回退到默认值', () => {
    const definition = fakeWidget({
      version: 1,
      createData: () => ({ city: '北京' }),
      dataSchema: z.object({ city: z.string().min(1) }),
    })
    const next = normalizeWidgetConfig({ type: 'demo', data: { city: '' } }, definition)
    expect(next.data).toEqual({ city: '北京' })
  })

  it('已是最新版本且数据合法时避免产生新对象', () => {
    const definition = fakeWidget({
      version: 1,
      dataSchema: z.object({ city: z.string() }),
    })
    const config = { type: 'demo', data: { city: '北京' }, v: 1 }
    expect(normalizeWidgetConfig(config, definition)).toBe(config)
  })
})
