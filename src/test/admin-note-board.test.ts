import { describe, expect, it } from 'vitest'
import type { AdminNote } from '@/types'
import {
  NOTE_FONT_SIZE_DEFAULT,
  NOTE_INK_DARK,
  NOTE_INK_LIGHT,
  boardPointToPixels,
  deriveNoteTitle,
  moveBoardPoint,
  noteShowsTitle,
  pixelsToBoardPoint,
  randomNotePlacement,
  readableNoteInk,
  resolveNotePoint,
  resolveNoteVisual,
} from '../features/admin-notes/model/note-board'

function makeNote(overrides: Partial<AdminNote> = {}): AdminNote {
  return {
    id: 'note_0000000000000001',
    title: '留言标题',
    body: '留言正文',
    version: 1,
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  }
}

describe('便利贴随机位置与样式', () => {
  it('随机位置与旋转始终落在黑板可读范围内', () => {
    const values = [0.25, 0.75, 0.8]
    const random = () => values.shift() ?? 0
    const placement = randomNotePlacement(random)

    expect(placement.x).toBe(0.25)
    expect(placement.y).toBe(0.75)
    expect(placement.rotation).toBeCloseTo(1.8)
    expect(randomNotePlacement(() => 1.5)).toEqual({
      x: 1,
      y: 1,
      rotation: 3,
    })
    expect(randomNotePlacement(() => -0.5)).toEqual({
      x: 0,
      y: 0,
      rotation: -3,
    })
    expect(randomNotePlacement(() => 0.1)).not.toEqual(
      randomNotePlacement(() => 0.9),
    )
  })

  it('根据背景亮度自动选择深色或浅色文字', () => {
    expect(readableNoteInk('#ffe98a')).toBe(NOTE_INK_DARK)
    expect(readableNoteInk('#ffffff')).toBe(NOTE_INK_DARK)
    expect(readableNoteInk('#2d2a26')).toBe(NOTE_INK_LIGHT)
    expect(readableNoteInk('not-a-color')).toBe(NOTE_INK_DARK)
  })

  it('旧留言没有样式时使用稳定的回退颜色与旋转', () => {
    const note = makeNote({ id: 'legacy-note' })
    const first = resolveNoteVisual(note)

    expect(first).toEqual(resolveNoteVisual(note))
    expect(first.fontSize).toBe(NOTE_FONT_SIZE_DEFAULT)
    expect(Math.abs(first.rotation)).toBeLessThanOrEqual(3)
  })

  it('合法样式优先，非法字段分别回退默认值', () => {
    const styled = makeNote({
      style: {
        color: '#9AD0FF',
        fontSize: 24,
        rotation: -2.5,
      },
    })
    expect(resolveNoteVisual(styled)).toEqual({
      color: '#9ad0ff',
      fontSize: 24,
      rotation: -2.5,
    })

    const invalid = makeNote({
      id: 'invalid-style',
      style: { color: 'red', fontSize: 99, rotation: 30 },
    })
    expect(resolveNoteVisual(invalid)).toEqual({
      ...resolveNoteVisual(makeNote({ id: 'invalid-style' })),
    })
  })

  it('旧数据缺少坐标时逐项回退，已有坐标不会被覆盖', () => {
    expect(resolveNotePoint(makeNote(), { x: 0.2, y: 0.8 })).toEqual({
      x: 0.2,
      y: 0.8,
    })
    expect(
      resolveNotePoint(
        makeNote({ style: { x: 0.35, y: 2 } }),
        { x: 0.2, y: 0.8 },
      ),
    ).toEqual({ x: 0.35, y: 0.8 })
  })
})

describe('便利贴标题与黑板坐标', () => {
  it('标题取首行非空文本并限制为 80 字', () => {
    expect(deriveNoteTitle('\n  第一行公告  \n第二行正文')).toBe('第一行公告')
    expect(deriveNoteTitle('   ')).toBe('便利贴')
    expect(deriveNoteTitle('字'.repeat(100))).toHaveLength(80)
  })

  it('标题与正文首行一致时不重复展示标题', () => {
    const body = '第一行公告\n第二行正文'
    expect(
      noteShowsTitle(makeNote({ title: deriveNoteTitle(body), body })),
    ).toBe(false)
    expect(
      noteShowsTitle(makeNote({ title: '自定义标题', body })),
    ).toBe(true)
    expect(noteShowsTitle(makeNote({ title: '   ', body }))).toBe(false)
  })

  it('归一化坐标与像素坐标双向换算并限制在黑板内', () => {
    expect(boardPointToPixels({ x: 0, y: 0 }, 560, 640)).toEqual({
      left: 0,
      top: 0,
    })
    expect(boardPointToPixels({ x: 1, y: 1 }, 560, 640)).toEqual({
      left: 392,
      top: 472,
    })
    expect(boardPointToPixels({ x: 2, y: -1 }, 560, 640)).toEqual({
      left: 392,
      top: 0,
    })
    expect(pixelsToBoardPoint(196, 236, 560, 640)).toEqual({ x: 0.5, y: 0.5 })
    expect(pixelsToBoardPoint(-50, 9999, 560, 640)).toEqual({ x: 0, y: 1 })
    expect(boardPointToPixels({ x: 0.5, y: 0.5 }, 100, 100)).toEqual({
      left: 0,
      top: 0,
    })
  })

  it('拖动后坐标不会越出黑板边界', () => {
    expect(moveBoardPoint({ x: 0.25, y: 0.25 }, 98, 118, 560, 640)).toEqual({
      x: 0.5,
      y: 0.5,
    })
    expect(moveBoardPoint({ x: 0.5, y: 0.5 }, 9999, 9999, 560, 640)).toEqual({
      x: 1,
      y: 1,
    })
    expect(
      moveBoardPoint({ x: 0.5, y: 0.5 }, -9999, -9999, 560, 640),
    ).toEqual({
      x: 0,
      y: 0,
    })
  })
})
