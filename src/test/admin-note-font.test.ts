import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const projectRoot = process.cwd()

describe('留言板手写字体资源', () => {
  it('随项目提供本地字体与开源授权', () => {
    const fontPath = join(
      projectRoot,
      'public/fonts/lxgw-wenkai-note.woff2',
    )
    const licensePath = join(
      projectRoot,
      'public/fonts/LXGW-WenKai-OFL.txt',
    )

    expect(existsSync(fontPath)).toBe(true)
    expect(existsSync(licensePath)).toBe(true)
    expect(readFileSync(fontPath).subarray(0, 4).toString('ascii')).toBe('wOF2')
    expect(readFileSync(licensePath, 'utf8')).toContain(
      'SIL Open Font License, Version 1.1',
    )
  })

  it('字体仅通过留言板样式声明与专用类使用', () => {
    const style = readFileSync(
      join(projectRoot, 'src/styles/admin-notes.css'),
      'utf8',
    )
    const sticky = readFileSync(
      join(projectRoot, 'src/features/admin-notes/AdminNoteSticky.tsx'),
      'utf8',
    )

    expect(style).toContain("font-family: 'LXGW WenKai Note'")
    expect(style).toContain('/fonts/lxgw-wenkai-note.woff2')
    expect(sticky).toContain('admin-note-handwriting')
    expect(sticky).toContain('LXGW WenKai Note')
  })
})
