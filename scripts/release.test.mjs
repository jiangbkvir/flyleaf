// @vitest-environment node

import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  bumpProjectVersion,
  bumpVersion,
  classifyChanges,
  compareVersions,
  isDocumentationOnly,
  parseVersion,
  previousPackageVersion,
  shouldDeploy,
  validateProjectVersion,
} from './release.mjs'
import { mergeMessageFromGit } from './release-message.mjs'

const temporaryDirectories = []
const gitLocationVariables = [
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
  'GIT_COMMON_DIR',
  'GIT_DIR',
  'GIT_INDEX_FILE',
  'GIT_NAMESPACE',
  'GIT_OBJECT_DIRECTORY',
  'GIT_PREFIX',
  'GIT_QUARANTINE_PATH',
  'GIT_WORK_TREE',
]

function isolatedGitEnvironment() {
  const env = { ...process.env }
  for (const key of gitLocationVariables) delete env[key]
  return env
}

function createProject(version = '3.0.0') {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'flyleaf-release-'))
  temporaryDirectories.push(directory)
  writeFileSync(
    path.join(directory, 'package.json'),
    `${JSON.stringify({ name: 'fixture', private: true, version }, null, 2)}\n`,
  )
  writeFileSync(
    path.join(directory, 'package-lock.json'),
    `${JSON.stringify(
      {
        name: 'fixture',
        version,
        lockfileVersion: 3,
        packages: { '': { name: 'fixture', version } },
      },
      null,
      2,
    )}\n`,
  )
  writeFileSync(path.join(directory, 'README.md'), '# fixture\n')
  return directory
}

function git(directory, ...args) {
  return execFileSync('git', args, {
    cwd: directory,
    env: isolatedGitEnvironment(),
    encoding: 'utf8',
  }).trim()
}

function initializeRepository(directory) {
  git(directory, 'init', '--quiet')
  git(directory, 'config', 'user.name', 'Flyleaf Test')
  git(directory, 'config', 'user.email', 'flyleaf@example.com')
  git(directory, 'add', '.')
  git(directory, 'commit', '--quiet', '-m', 'initial')
  return git(directory, 'rev-parse', 'HEAD')
}

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe('版本解析与升级', () => {
  it('接受 Chrome 兼容的三段版本号', () => {
    expect(parseVersion('3.0.0')).toBe('3.0.0')
    expect(parseVersion(' 65535.12.65535 ')).toBe('65535.12.65535')
  })

  it('拒绝非三段、前导零和越界版本号', () => {
    expect(() => parseVersion('3.0')).toThrow()
    expect(() => parseVersion('3.0.0-beta')).toThrow()
    expect(() => parseVersion('03.0.0')).toThrow()
    expect(() => parseVersion('3.65536.0')).toThrow()
  })

  it('按数字而非字符串比较版本', () => {
    expect(compareVersions('3.10.0', '3.9.9')).toBe(1)
    expect(compareVersions('3.0.0', '3.0.0')).toBe(0)
    expect(compareVersions('2.9848.7', '3.0.0')).toBe(-1)
  })

  it('升级 patch、minor、major 或自定义版本', () => {
    expect(bumpVersion('3.2.4', 'patch')).toBe('3.2.5')
    expect(bumpVersion('3.2.4', 'minor')).toBe('3.3.0')
    expect(bumpVersion('3.2.4', 'major')).toBe('4.0.0')
    expect(bumpVersion('3.2.4', '3.10.0')).toBe('3.10.0')
    expect(() => bumpVersion('3.2.4', '3.2.4')).toThrow()
  })
})

describe('项目版本元数据', () => {
  it('同步更新 package.json 与 package-lock.json', () => {
    const directory = createProject()
    expect(bumpProjectVersion('minor', directory)).toBe('3.1.0')
    expect(validateProjectVersion(directory)).toBe('3.1.0')

    const packageJson = JSON.parse(readFileSync(path.join(directory, 'package.json'), 'utf8'))
    const lock = JSON.parse(readFileSync(path.join(directory, 'package-lock.json'), 'utf8'))
    expect(packageJson.version).toBe('3.1.0')
    expect(lock.version).toBe('3.1.0')
    expect(lock.packages[''].version).toBe('3.1.0')
  })

  it('发现 package-lock.json 版本漂移', () => {
    const directory = createProject()
    const lockFile = path.join(directory, 'package-lock.json')
    const lock = JSON.parse(readFileSync(lockFile, 'utf8'))
    lock.packages[''].version = '3.0.1'
    writeFileSync(lockFile, `${JSON.stringify(lock, null, 2)}\n`)

    expect(() => validateProjectVersion(directory)).toThrow('不一致')
  })
})

describe('发布变更分类', () => {
  it('识别纯文档变更', () => {
    expect(
      isDocumentationOnly([
        'README.md',
        'README.zh-CN.md',
        'docs/workflow.md',
        'AI_CODING.md',
      ]),
    ).toBe(true)
    expect(isDocumentationOnly(['README.md', 'src/app/HomePage.tsx'])).toBe(false)
    expect(isDocumentationOnly([])).toBe(false)
  })

  it('根据 Git 变更输出 docs-only 或 deployable', () => {
    const directory = createProject()
    const base = initializeRepository(directory)
    writeFileSync(path.join(directory, 'README.md'), '# updated\n')
    writeFileSync(path.join(directory, 'README.zh-CN.md'), '# 已更新\n')
    git(directory, 'add', 'README.md', 'README.zh-CN.md')
    git(directory, 'commit', '--quiet', '-m', 'docs')
    expect(classifyChanges(directory, base)).toBe('docs-only')

    mkdirSync(path.join(directory, 'src'), { recursive: true })
    writeFileSync(path.join(directory, 'src', 'feature.ts'), 'export const value = 1\n')
    git(directory, 'add', 'src/feature.ts')
    git(directory, 'commit', '--quiet', '-m', 'feature')
    expect(classifyChanges(directory, base)).toBe('deployable')
  })

  it('源码重命名进 docs 目录仍视为可部署改动', () => {
    const directory = createProject()
    mkdirSync(path.join(directory, 'src'), { recursive: true })
    mkdirSync(path.join(directory, 'docs'), { recursive: true })
    writeFileSync(path.join(directory, 'src', 'feature.ts'), 'export const value = 1\n')
    const base = initializeRepository(directory)
    git(directory, 'mv', 'src/feature.ts', 'docs/feature.ts')
    git(directory, 'commit', '--quiet', '-m', 'move feature into docs')

    expect(classifyChanges(directory, base)).toBe('deployable')
  })
})

describe('发布合并说明与 Git 历史', () => {
  it('只读取 dev 新增提交，并用生成的多段消息完成 --no-ff 合并', () => {
    const directory = createProject('3.0.0')
    const base = initializeRepository(directory)
    git(directory, 'branch', '-M', 'main')
    git(directory, 'switch', '-q', '-c', 'dev')
    writeFileSync(path.join(directory, 'feature.txt'), 'feature\n')
    git(directory, 'add', 'feature.txt')
    git(directory, 'commit', '--quiet', '-m', 'feat(home): 增加动态搜索提示')
    git(directory, 'switch', '-q', '-c', 'feature/widgets')
    writeFileSync(path.join(directory, 'widget.txt'), 'widget\n')
    git(directory, 'add', 'widget.txt')
    git(directory, 'commit', '--quiet', '-m', 'fix(widgets): 修复刷新按钮旋转')
    git(directory, 'switch', '-q', 'dev')
    writeFileSync(path.join(directory, 'performance.txt'), 'performance\n')
    git(directory, 'add', 'performance.txt')
    git(directory, 'commit', '--quiet', '-m', 'perf(home): 优化首屏加载')
    git(
      directory,
      'merge',
      '--no-ff',
      '--quiet',
      '-m',
      'chore: 合并小组件刷新分支',
      'feature/widgets',
    )
    writeFileSync(path.join(directory, 'package.json'), '{"version":"3.0.1"}\n')
    git(directory, 'add', 'package.json')
    git(directory, 'commit', '--quiet', '-m', 'chore(release): 发布 v3.0.1')

    const message = mergeMessageFromGit(directory, {
      base,
      head: 'dev',
      version: '3.0.1',
      mode: 'release',
    })
    expect(message.split('\n')[0]).toBe(
      'chore(release): 发布 v3.0.1：增加动态搜索提示、修复刷新按钮旋转等 3 项更新',
    )
    expect(message).not.toContain('- chore(release): 发布 v3.0.1')
    expect(message).not.toContain('合并小组件刷新分支')

    git(directory, 'switch', 'main')
    git(directory, 'merge', '--no-ff', '--quiet', '-m', message, 'dev')
    expect(git(directory, 'show', '-s', '--format=%s', 'HEAD')).toBe(
      'chore(release): 发布 v3.0.1：增加动态搜索提示、修复刷新按钮旋转等 3 项更新',
    )
    expect(git(directory, 'show', '-s', '--format=%b', 'HEAD')).toContain(
      '- feat(home): 增加动态搜索提示',
    )
  })
})

describe('部署版本门禁', () => {
  it('只有版本严格递增时才部署', () => {
    const directory = createProject()
    const base = initializeRepository(directory)
    expect(shouldDeploy(directory, base)).toBe(false)

    bumpProjectVersion('patch', directory)
    git(directory, 'add', 'package.json', 'package-lock.json')
    git(directory, 'commit', '--quiet', '-m', 'release')
    expect(shouldDeploy(directory, base)).toBe(true)
  })

  it('拒绝版本倒退', () => {
    const directory = createProject('2.0.0')
    const base = initializeRepository(directory)
    for (const file of ['package.json', 'package-lock.json']) {
      const pathname = path.join(directory, file)
      const json = JSON.parse(readFileSync(pathname, 'utf8'))
      json.version = '1.9.9'
      if (json.packages?.['']) json.packages[''].version = '1.9.9'
      writeFileSync(pathname, `${JSON.stringify(json, null, 2)}\n`)
    }
    git(directory, 'add', 'package.json', 'package-lock.json')
    git(directory, 'commit', '--quiet', '-m', 'invalid release')

    expect(() => shouldDeploy(directory, base)).toThrow('低于')
  })

  it('基础提交没有 package.json 时按 0.0.0 处理', () => {
    const directory = mkdtempSync(path.join(os.tmpdir(), 'flyleaf-release-empty-'))
    temporaryDirectories.push(directory)
    writeFileSync(path.join(directory, 'README.md'), '# empty\n')
    const base = initializeRepository(directory)
    writeFileSync(
      path.join(directory, 'package.json'),
      `${JSON.stringify({ name: 'fixture', private: true, version: '1.0.0' }, null, 2)}\n`,
    )
    writeFileSync(
      path.join(directory, 'package-lock.json'),
      `${JSON.stringify(
        {
          name: 'fixture',
          version: '1.0.0',
          lockfileVersion: 3,
          packages: { '': { name: 'fixture', version: '1.0.0' } },
        },
        null,
        2,
      )}\n`,
    )
    git(directory, 'add', 'package.json', 'package-lock.json')
    git(directory, 'commit', '--quiet', '-m', 'add version')

    expect(previousPackageVersion(directory, base)).toBe('0.0.0')
    expect(shouldDeploy(directory, base)).toBe(true)
  })

  it('工作树删除 package.json 后仍从 base 提交读取旧版本', () => {
    const directory = createProject('2.0.0')
    const base = initializeRepository(directory)
    rmSync(path.join(directory, 'package.json'))
    git(directory, 'add', '-u')
    git(directory, 'commit', '--quiet', '-m', 'remove package metadata')

    expect(previousPackageVersion(directory, base)).toBe('2.0.0')
  })

  it('全零基础提交按 0.0.0 处理', () => {
    const directory = createProject()
    expect(previousPackageVersion(directory, '0'.repeat(40))).toBe('0.0.0')
    expect(shouldDeploy(directory, '0'.repeat(40))).toBe(true)
  })
})
