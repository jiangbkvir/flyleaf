import { describe, expect, it } from 'vitest'
import {
  adminNoteVisual,
  hashAdminNoteId,
} from '../features/admin-notes/model/note-visual'

describe('留言贴纸视觉规则', () => {
  it('相同 ID 始终生成一致的版式，不受正文内容影响', () => {
    expect(hashAdminNoteId('note-stable')).toBe(hashAdminNoteId('note-stable'))
    expect(adminNoteVisual('note-stable')).toEqual(adminNoteVisual('note-stable'))
    expect(adminNoteVisual('another-note')).not.toEqual(
      adminNoteVisual('note-stable'),
    )
  })

  it('旋转、偏移与胶带位置保持在可读范围内', () => {
    const visual = adminNoteVisual('note-range')

    expect(visual.rotation).toBeGreaterThanOrEqual(-3.5)
    expect(visual.rotation).toBeLessThanOrEqual(3.5)
    expect(visual.offsetX).toBeGreaterThanOrEqual(-4)
    expect(visual.offsetX).toBeLessThanOrEqual(4)
    expect(visual.tapeLeft).toBeGreaterThanOrEqual(20)
    expect(visual.tapeLeft).toBeLessThanOrEqual(74)
  })
})
