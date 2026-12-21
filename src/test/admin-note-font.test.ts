import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const projectRoot = process.cwd()

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = join(directory, entry.name)
    if (entry.isDirectory()) {
      return entry.name === 'test' ? [] : sourceFiles(target)
    }
    return /\.(?:ts|tsx)$/u.test(entry.name) ? [target] : []
  })
}

describe('留言板手写字体资源', () => {
  it('随项目提供全部本地悠哉字体分片与开源授权', () => {
    const fontDirectory = join(projectRoot, 'public/fonts/yozai')
    const fontStyle = readFileSync(
      join(projectRoot, 'src/features/admin-notes/yozai-font.css'),
      'utf8',
    )
    const fontFiles = readdirSync(fontDirectory)
      .filter((name) => name.endsWith('.woff2'))
      .sort()
    const referencedFiles = [
      ...fontStyle.matchAll(/url\('\/fonts\/yozai\/([^']+\.woff2)'\)/g),
    ]
      .map((match) => match[1])
      .sort()

    expect(fontFiles.length).toBeGreaterThan(0)
    expect(referencedFiles).toEqual(fontFiles)
    expect(fontStyle.match(/@font-face/g)).toHaveLength(fontFiles.length)
    expect(fontStyle).not.toMatch(/url\(['"]?https?:/i)
    expect(fontStyle).not.toContain('local(')

    for (const file of fontFiles) {
      const fontPath = join(fontDirectory, file)
      expect(existsSync(fontPath)).toBe(true)
      expect(readFileSync(fontPath).subarray(0, 4).toString('ascii')).toBe('wOF2')
    }

    const license = readFileSync(join(fontDirectory, 'OFL.txt'), 'utf8')
    expect(license).toContain('SIL Open Font License, Version 1.1')
    expect(license).toContain('LXGW')
    expect(license).toContain('Y.OzVox')
  })

  it('仅便利贴正文使用悠哉字体，输入框与其他界面保持原字体', () => {
    const style = readFileSync(
      join(projectRoot, 'src/styles/admin-notes.css'),
      'utf8',
    )
    const sticky = readFileSync(
      join(projectRoot, 'src/features/admin-notes/AdminNoteSticky.tsx'),
      'utf8',
    )
    const composer = readFileSync(
      join(projectRoot, 'src/features/admin-notes/AdminNoteComposer.tsx'),
      'utf8',
    )
    const editor = readFileSync(
      join(projectRoot, 'src/features/admin-notes/AdminNoteEditorDialog.tsx'),
      'utf8',
    )
    const indexStyle = readFileSync(join(projectRoot, 'src/index.css'), 'utf8')

    expect(style).toContain("font-family: 'Yozai'")
    expect(style).not.toContain('LXGW WenKai Note')
    expect(style).not.toContain('lxgw-wenkai-note.woff2')
    expect(sticky).toContain("'Yozai', 'Kaiti SC', 'STKaiti', 'KaiTi', cursive")
    expect(sticky).toContain('admin-note-handwriting')
    expect(sticky).toContain("import './yozai-font.css'")
    expect(composer).not.toContain('admin-note-handwriting')
    expect(composer).not.toContain('Yozai')
    expect(editor).not.toContain('admin-note-handwriting')
    expect(editor).not.toContain('Yozai')
    expect(indexStyle).not.toContain('yozai-font.css')
    expect(
      existsSync(join(projectRoot, 'public/fonts/lxgw-wenkai-note.woff2')),
    ).toBe(false)

    const fontUsers = sourceFiles(join(projectRoot, 'src'))
      .filter((file) => /Yozai|admin-note-handwriting/u.test(readFileSync(file, 'utf8')))
      .map((file) => relative(projectRoot, file))
    expect(fontUsers).toEqual([
      'src/features/admin-notes/AdminNoteSticky.tsx',
    ])
  })

  it('扩展构建会打包本地字体并为其配置长期缓存', () => {
    const buildScript = readFileSync(
      join(projectRoot, 'scripts/build-extension.mjs'),
      'utf8',
    )
    const headers = readFileSync(join(projectRoot, 'public/_headers'), 'utf8')

    expect(buildScript).toContain("'fonts/yozai'")
    expect(headers).toContain('/fonts/yozai/*')
    expect(headers).toContain(
      'Cache-Control: public, max-age=31536000, immutable',
    )
    expect(headers).not.toContain('fontsapi.zeoseven.com')
  })
})
