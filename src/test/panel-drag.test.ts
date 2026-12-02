import { describe, expect, it } from 'vitest'
import {
  PANEL_MARGIN,
  clampPanelRect,
  defaultPanelRect,
  isPanelRect,
  snapPanelRect,
} from '@/lib/ui/panel-drag'

function expectInside(
  rect: { x: number; y: number; width: number; height: number },
  viewport: { width: number; height: number },
) {
  expect(rect.x).toBeGreaterThanOrEqual(PANEL_MARGIN)
  expect(rect.y).toBeGreaterThanOrEqual(PANEL_MARGIN)
  expect(rect.x + rect.width).toBeLessThanOrEqual(viewport.width - PANEL_MARGIN)
  expect(rect.y + rect.height).toBeLessThanOrEqual(viewport.height - PANEL_MARGIN)
}

describe('悬浮卡片几何', () => {
  it('默认位置始终位于视口内', () => {
    const viewports = [
      { width: 1440, height: 900 },
      { width: 1024, height: 700 },
      { width: 768, height: 520 },
      { width: 360, height: 420 },
    ]

    for (const viewport of viewports) {
      expectInside(defaultPanelRect(viewport), viewport)
    }
  })

  it('越界时贴回视口边缘', () => {
    const viewport = { width: 1000, height: 800 }
    expect(clampPanelRect({ x: -100, y: -50, width: 400, height: 400 }, viewport)).toEqual({
      x: PANEL_MARGIN,
      y: PANEL_MARGIN,
      width: 400,
      height: 400,
    })
    expect(clampPanelRect({ x: 900, y: 700, width: 400, height: 400 }, viewport)).toEqual({
      x: 584,
      y: 384,
      width: 400,
      height: 400,
    })
  })

  it('尺寸超过视口时收缩到可用范围', () => {
    const viewport = { width: 1000, height: 800 }
    const rect = clampPanelRect({ x: 0, y: 0, width: 5000, height: 5000 }, viewport)

    expect(rect.width).toBe(968)
    expect(rect.height).toBe(768)
    expectInside(rect, viewport)
  })

  it('靠近边缘时吸附，超出距离不吸附', () => {
    const viewport = { width: 1000, height: 800 }
    const base = { width: 400, height: 300 }

    expect(snapPanelRect({ ...base, x: 20, y: 30 }, viewport)).toMatchObject({
      x: PANEL_MARGIN,
      y: PANEL_MARGIN,
    })
    expect(snapPanelRect({ ...base, x: 580, y: 480 }, viewport)).toMatchObject({ x: 584, y: 484 })
    expect(snapPanelRect({ ...base, x: 200, y: 200 }, viewport)).toMatchObject({ x: 200, y: 200 })
  })

  it('校验持久化尺寸', () => {
    expect(isPanelRect({ x: 1, y: 2, width: 3, height: 4 })).toBe(true)
    expect(isPanelRect({ x: 1, y: 2, width: 3 })).toBe(false)
    expect(isPanelRect({ x: Number.NaN, y: 2, width: 3, height: 4 })).toBe(false)
    expect(isPanelRect(null)).toBe(false)
  })
})
