// @vitest-environment node

import { describe, expect, it, vi } from 'vitest'
import {
  findDuplicateMedia,
  findMediaCandidates,
  sha256Hex,
} from '../features/wallpaper/model/media-dedupe'

function record(id: string, content: string, type = 'image/png') {
  const blob = new Blob([content], { type })
  return {
    id,
    name: `${id}.png`,
    type,
    size: blob.size,
    blob,
    createdAt: 1,
  }
}

describe('壁纸媒体查重', () => {
  it('只比较类型和大小相同的记录', () => {
    const records = [
      record('same-size', 'abc'),
      record('other-size', 'abcdef'),
      record('other-type', 'abc', 'image/jpeg'),
    ]
    const file = new Blob(['abc'], { type: 'image/png' })

    expect(findMediaCandidates(records, file).map((item) => item.id)).toEqual([
      'same-size',
    ])
  })

  it('命中相同内容时复用原记录', async () => {
    const records = [record('first', 'abc'), record('second', 'xyz')]
    const file = new Blob(['xyz'], { type: 'image/png' })
    const duplicate = await findDuplicateMedia(
      records,
      file,
      async (blob) => blob.text(),
    )

    expect(duplicate?.id).toBe('second')
  })

  it('没有同类型同大小的候选时不计算摘要', async () => {
    const digest = vi.fn(async () => 'unused')
    const file = new Blob(['abc'], { type: 'image/png' })

    const duplicate = await findDuplicateMedia(
      [record('video', 'abc', 'video/mp4')],
      file,
      digest,
    )

    expect(duplicate).toBeNull()
    expect(digest).not.toHaveBeenCalled()
  })

  it('计算标准 SHA-256 十六进制摘要', async () => {
    await expect(sha256Hex(new Blob(['abc']))).resolves.toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })
})
