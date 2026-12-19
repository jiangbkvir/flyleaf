// @vitest-environment node

import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  buildReleaseNotes,
  changelogFromCommitSubjects,
  changelogFromMergeBody,
  loadChangelogFromGit,
  previousReleaseTag,
} from './release-notes.mjs'

const temporaryDirectories = []

afterEach(() => {
  while (temporaryDirectories.length > 0) {
    rmSync(temporaryDirectories.pop(), { force: true, recursive: true })
  }
})

function createRepository() {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'flyleaf-notes-'))
  temporaryDirectories.push(directory)
  execFileSync('git', ['init', '--quiet'], { cwd: directory })
  execFileSync('git', ['config', 'user.name', 'Flyleaf Test'], { cwd: directory })
  execFileSync('git', ['config', 'user.email', 'flyleaf@example.com'], {
    cwd: directory,
  })
  writeFileSync(path.join(directory, 'README.md'), '# fixture\n')
  git(directory, 'add', '.')
  git(directory, 'commit', '--quiet', '-m', 'initial')
  return directory
}

function git(directory, ...args) {
  return execFileSync('git', args, {
    cwd: directory,
    encoding: 'utf8',
  }).trim()
}

function commit(directory, message) {
  const file = path.join(directory, `note-${Math.random().toString(16).slice(2)}.txt`)
  writeFileSync(file, `${message}\n`)
  git(directory, 'add', '.')
  git(directory, 'commit', '--quiet', '-m', message)
  return git(directory, 'rev-parse', 'HEAD')
}

describe('Release 更新日志', () => {
  it('从合并提交正文提取完整更新清单', () => {
    const body = [
      '本次发布包含以下 3 项更新：',
      '- feat: 添加多语言',
      '- fix: 修复壁纸路径',
      '- docs: 更新发布文档',
    ].join('\n')

    expect(changelogFromMergeBody(body)).toBe(body)
  })

  it('没有更新清单标题时返回空字符串', () => {
    expect(changelogFromMergeBody('自动构建说明')).toBe('')
    expect(changelogFromMergeBody('')).toBe('')
  })

  it('没有合并正文时按提交列表生成清单并忽略版本提交', () => {
    expect(
      changelogFromCommitSubjects([
        'feat: 添加多语言',
        'chore(release): 发布 v3.1.1',
        'fix: 修复问题',
      ]),
    ).toBe(
      [
        '本次发布包含以下 2 项更新：',
        '- feat: 添加多语言',
        '- fix: 修复问题',
      ].join('\n'),
    )
    expect(changelogFromCommitSubjects([])).toBe('本次发布包含版本升级。')
  })

  it('生成包含真实日志、商店入口和安装包的 Release 正文', () => {
    const notes = buildReleaseNotes({
      version: '3.1.0',
      changelog: '本次发布包含以下 1 项更新：\n- feat: 添加多语言',
      archiveName: 'flyleaf-extension-v3.1.0.zip',
      storeUrl: 'https://chromewebstore.google.com/detail/example',
    })

    expect(notes).toContain('## 本次更新')
    expect(notes).toContain('- feat: 添加多语言')
    expect(notes).toContain(
      '[Chrome 应用商店](https://chromewebstore.google.com/detail/example)',
    )
    expect(notes).toContain('flyleaf-extension-v3.1.0.zip')
    expect(notes).not.toContain('此版本由 GitHub Actions 自动构建')
  })

  it('优先使用合并提交正文，而不是重新扫描提交', () => {
    const directory = createRepository()
    git(directory, 'tag', 'v1.0.0')
    commit(directory, 'feat: 新功能')
    const baseBranch = git(directory, 'rev-parse', '--abbrev-ref', 'HEAD')
    git(directory, 'checkout', '--quiet', '-b', 'release')
    commit(directory, 'fix: 修复问题')
    git(directory, 'checkout', '--quiet', baseBranch)
    commit(directory, 'docs: 文档更新')
    git(directory, 'merge', '--no-ff', 'release', '-m', [
      'chore(release): 发布 v1.1.0',
      '',
      '本次发布包含以下 2 项更新：',
      '- feat: 新功能',
      '- fix: 修复问题',
    ].join('\n'))
    git(directory, 'tag', 'v1.1.0')

    const changelog = loadChangelogFromGit(directory, {
      version: '1.1.0',
      head: 'HEAD',
      tag: 'v1.1.0',
    })
    expect(changelog).toContain('- feat: 新功能')
    expect(changelog).toContain('- fix: 修复问题')
    expect(changelog).not.toContain('docs: 文档更新')
    expect(previousReleaseTag(directory, 'HEAD', 'v1.1.0')).toBe('v1.0.0')
  })

  it('非合并提交回退到上一个 Tag 的提交清单', () => {
    const directory = createRepository()
    git(directory, 'tag', 'v1.0.0')
    commit(directory, 'feat: 新功能')
    commit(directory, 'fix: 修复问题')

    const changelog = loadChangelogFromGit(directory, {
      version: '1.0.1',
      head: 'HEAD',
      tag: 'v1.0.1',
    })
    expect(changelog).toContain('本次发布包含以下 2 项更新：')
    expect(changelog).toContain('- feat: 新功能')
    expect(changelog).toContain('- fix: 修复问题')
  })
})
