import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, relative } from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { afterEach, describe, expect, it } from 'vitest'
import { SITE } from '@/config/site'

const root = process.cwd()
const gitIntegrationTimeout = 45_000
const packageJson = JSON.parse(
  readFileSync(join(root, 'package.json'), 'utf8'),
) as {
  version: string
  scripts: Record<string, string>
}

const temporaryDirectories: string[] = []

function isolatedGitEnvironment(): NodeJS.ProcessEnv {
  const env = { ...process.env }
  for (const key of [
    'GIT_ALTERNATE_OBJECT_DIRECTORIES',
    'GIT_COMMON_DIR',
    'GIT_DIR',
    'GIT_INDEX_FILE',
    'GIT_NAMESPACE',
    'GIT_OBJECT_DIRECTORY',
    'GIT_PREFIX',
    'GIT_QUARANTINE_PATH',
    'GIT_WORK_TREE',
    'PUSS_COMMAND_ALLOW_MAIN_COMMIT',
    'PUSS_COMMAND_ALLOW_PUSH',
    'PUSS_COMMAND_VERIFIED_TREE',
  ]) {
    delete env[key]
  }
  return env
}

function read(relativePath: string): string {
  return readFileSync(join(root, relativePath), 'utf8')
}

function walk(directory: string): string[] {
  if (!existsSync(directory)) return []
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

function filesMatching(directory: string, pattern: RegExp): string[] {
  return walk(directory)
    .filter((path) => pattern.test(path))
    .sort()
}

function createHookRepository(): {
  cwd: string
  hook: string
  log: string
} {
  const cwd = mkdtempSync(join(tmpdir(), 'flyleaf-pre-commit-'))
  temporaryDirectories.push(cwd)
  const env = isolatedGitEnvironment()
  execFileSync('git', ['init', '-b', 'dev'], { cwd, env, stdio: 'pipe' })
  execFileSync('git', ['config', 'user.name', 'Flyleaf Test'], {
    cwd,
    env,
    stdio: 'pipe',
  })
  execFileSync('git', ['config', 'user.email', 'test@flyleaf.local'], {
    cwd,
    env,
    stdio: 'pipe',
  })
  writeFileSync(join(cwd, 'README.md'), '# test\n')
  execFileSync('git', ['add', 'README.md'], { cwd, env, stdio: 'pipe' })
  execFileSync('git', ['commit', '-m', 'test: 初始化测试仓库'], {
    cwd,
    env,
    stdio: 'pipe',
  })

  const hook = join(cwd, '.githooks', 'pre-commit')
  execFileSync('mkdir', ['-p', join(cwd, '.githooks')], { stdio: 'pipe' })
  copyFileSync(join(root, '.githooks', 'pre-commit'), hook)
  chmodSync(hook, 0o755)

  const bin = join(cwd, 'bin')
  execFileSync('mkdir', ['-p', bin], { stdio: 'pipe' })
  const npm = join(bin, 'npm')
  const log = join(cwd, 'npm-calls.log')
  writeFileSync(
    npm,
    [
      '#!/usr/bin/env bash',
      'set -Eeuo pipefail',
      'printf "%s\\n" "$*" >> "${FLYLEAF_TEST_NPM_LOG}"',
      'exit "${FLYLEAF_TEST_NPM_EXIT:-0}"',
      '',
    ].join('\n'),
  )
  chmodSync(npm, 0o755)

  return { cwd, hook, log }
}

function git(directory: string, ...args: string[]): string {
  return execFileSync('git', args, {
    cwd: directory,
    env: isolatedGitEnvironment(),
    encoding: 'utf8',
    stdio: 'pipe',
  }).trim()
}

function createPrePushRepository(
  initialVersion = '3.0.0',
  nextVersion = '3.0.1',
): {
  cwd: string
  hook: string
  baseOid: string
  headOid: string
} {
  const cwd = mkdtempSync(join(tmpdir(), 'flyleaf-pre-push-'))
  temporaryDirectories.push(cwd)
  const env = isolatedGitEnvironment()
  execFileSync('git', ['init', '-b', 'main'], { cwd, env, stdio: 'pipe' })
  execFileSync('git', ['config', 'user.name', 'Flyleaf Test'], {
    cwd,
    env,
    stdio: 'pipe',
  })
  execFileSync('git', ['config', 'user.email', 'test@flyleaf.local'], {
    cwd,
    env,
    stdio: 'pipe',
  })
  writeFileSync(
    join(cwd, 'package.json'),
    `${JSON.stringify({ name: 'fixture', private: true, version: initialVersion }, null, 2)}\n`,
  )
  execFileSync('git', ['add', 'package.json'], { cwd, env, stdio: 'pipe' })
  execFileSync('git', ['commit', '-m', 'test: 初始化 main 版本'], {
    cwd,
    env,
    stdio: 'pipe',
  })
  const baseOid = git(cwd, 'rev-parse', 'HEAD')

  writeFileSync(
    join(cwd, 'package.json'),
    `${JSON.stringify({ name: 'fixture', private: true, version: nextVersion }, null, 2)}\n`,
  )
  execFileSync('git', ['add', 'package.json'], { cwd, env, stdio: 'pipe' })
  execFileSync('git', ['commit', '--allow-empty', '-m', 'test: 准备发布提交'], {
    cwd,
    env,
    stdio: 'pipe',
  })
  const headOid = git(cwd, 'rev-parse', 'HEAD')
  git(cwd, 'branch', 'dev', headOid)

  const hook = join(cwd, '.githooks', 'pre-push')
  execFileSync('mkdir', ['-p', join(cwd, '.githooks')], { stdio: 'pipe' })
  copyFileSync(join(root, '.githooks', 'pre-push'), hook)
  chmodSync(hook, 0o755)

  return { cwd, hook, baseOid, headOid }
}

const zeroOid = '0000000000000000000000000000000000000000'

function pushLine(
  localRef: string,
  localOid: string,
  remoteRef: string,
  remoteOid: string,
): string {
  return `${localRef} ${localOid} ${remoteRef} ${remoteOid}`
}

function runPrePush(
  repository: ReturnType<typeof createPrePushRepository>,
  lines: string[],
  options: { allowRelease?: boolean } = {},
) {
  const env = isolatedGitEnvironment()
  if (options.allowRelease !== false) {
    env.PUSS_COMMAND_ALLOW_PUSH = '1'
  }
  return spawnSync('bash', [repository.hook, 'origin', 'https://example.invalid/flyleaf.git'], {
    cwd: repository.cwd,
    env,
    input: `${lines.join('\n')}\n`,
    encoding: 'utf8',
  })
}

function runHook(
  repository: ReturnType<typeof createHookRepository>,
  options: {
    npmExit?: number
    allowMainCommit?: boolean
    verifiedTree?: string
  } = {},
) {
  const env = {
    ...isolatedGitEnvironment(),
    PATH: `${join(repository.cwd, 'bin')}:${process.env.PATH ?? ''}`,
    FLYLEAF_TEST_NPM_LOG: repository.log,
    FLYLEAF_TEST_NPM_EXIT: String(options.npmExit ?? 0),
    PUSS_COMMAND_ALLOW_MAIN_COMMIT: options.allowMainCommit ? '1' : '0',
    ...(options.verifiedTree
      ? { PUSS_COMMAND_VERIFIED_TREE: options.verifiedTree }
      : {}),
  }
  return spawnSync('bash', [repository.hook], {
    cwd: repository.cwd,
    env,
    encoding: 'utf8',
  })
}

function npmCalls(repository: ReturnType<typeof createHookRepository>): string[] {
  if (!existsSync(repository.log)) return []
  return readFileSync(repository.log, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

afterEach(() => {
  while (temporaryDirectories.length > 0) {
    rmSync(temporaryDirectories.pop()!, { recursive: true, force: true })
  }
})

describe('工程版本与测试命令契约', () => {
  it('package.json 是唯一版本源，SITE 不维护独立版本', () => {
    expect(packageJson.version).toMatch(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/)
    expect(SITE.version).toBe(packageJson.version)
    expect(read('src/config/site.ts')).toContain(
      "import { version } from '../../package.json'",
    )
  })

  it('提交测试与完整验证命令始终保持串联', () => {
    expect(packageJson.scripts.test).toBe('vitest run')
    expect(packageJson.scripts.verify.split('&&').map((part) => part.trim())).toContain(
      'npm test',
    )
  })

  it('AI 规范要求新增功能必须附带单元测试并作为发布门禁', () => {
    const rules = read('AI_CODING.md')
    expect(rules).toContain('新增业务功能')
    expect(rules).toContain('必须')
    expect(rules).toContain('对应单元测试')
    expect(rules).toContain('不得提交')
    expect(rules).toContain('npm test')
    expect(rules).toContain('npm run verify')
  })

  it('发布脚本在中文标点前使用显式变量边界', () => {
    expect(read('puss.command')).not.toMatch(/\$[A-Z_][A-Z0-9_]*[（），。：、]/u)
  })

  it('发布脚本只在版本提升时创建 Tag，并原子推送 main、dev 与 Tag', () => {
    const source = read('puss.command')
    expect(source).toContain('git tag -a "$RELEASE_TAG"')
    expect(source).toContain('git branch -f "$DEV" HEAD')
    expect(source).toContain('ORIGINAL_DEV="$(git rev-parse "$DEV")"')
    expect(
      source.match(/PUSS_COMMAND_VERIFIED_TREE="\$VERIFIED_RELEASE_TREE"/gu),
    ).toHaveLength(2)
    expect(source).toContain(
      'git restore --source=HEAD --staged --worktree --',
    )
    expect(source).not.toContain('--no-verify')
    expect(source).toContain(
      'git push --atomic "$REMOTE" "$MAIN" "$DEV" "refs/tags/$RELEASE_TAG"',
    )
    expect(source).toContain('git push --atomic "$REMOTE" "$MAIN" "$DEV"')
  })

  it('合并提交标题与正文根据 dev 历史动态生成', () => {
    const source = read('puss.command')
    expect(source).not.toContain('合并 dev 分支（v')
    expect(source).toContain('node scripts/release-message.mjs')
    expect(source).toContain('-m "$RELEASE_MERGE_MESSAGE" "$DEV"')
  })

  it('Vitest 收集前端、Worker 与脚本测试', () => {
    const config = read('vitest.config.ts')
    expect(config).toContain("'src/**/*.test.{ts,tsx}'")
    expect(config).toContain("'worker/**/*.test.ts'")
    expect(config).toContain("'scripts/**/*.test.mjs'")
    expect(config).toContain("setupFiles: './src/test/setup.ts'")
  })

  it('单元测试不包含 only 或 skip 标记', () => {
    const files = [
      ...filesMatching(join(root, 'src'), /\.test\.(?:ts|tsx)$/),
      ...filesMatching(join(root, 'worker'), /\.test\.ts$/),
      ...filesMatching(join(root, 'scripts'), /\.test\.mjs$/),
    ]
    const forbidden = /(?:describe|it|test)\s*\.\s*(?:only|skip)\s*\(/
    const offenders = files.filter((path) => forbidden.test(readFileSync(path, 'utf8')))

    expect(offenders.map((path) => relative(root, path))).toEqual([])
  })

  it('测试文件基名唯一，避免报告与筛选歧义', () => {
    const files = [
      ...filesMatching(join(root, 'src'), /\.(?:test|spec)\.(?:ts|tsx)$/),
      ...filesMatching(join(root, 'worker'), /\.test\.ts$/),
      ...filesMatching(join(root, 'scripts'), /\.test\.mjs$/),
      ...filesMatching(join(root, 'e2e'), /\.spec\.ts$/),
    ]
    const byBasename = new Map<string, string[]>()
    for (const file of files) {
      const name = basename(file)
      byBasename.set(name, [...(byBasename.get(name) ?? []), relative(root, file)])
    }
    const duplicates = [...byBasename.entries()].filter(([, paths]) => paths.length > 1)

    expect(duplicates).toEqual([])
  })
})

describe('小组件目录与自动注册契约', () => {
  it('每个组件目录都包含固定入口，注册表只扫描配置目录', () => {
    const componentsRoot = join(root, 'src/widgets/components')
    const folders = readdirSync(componentsRoot).filter((name) =>
      statSync(join(componentsRoot, name)).isDirectory(),
    )
    expect(folders.length).toBeGreaterThan(0)

    for (const folder of folders) {
      expect(existsSync(join(componentsRoot, folder, 'widget.config.ts')), folder).toBe(
        true,
      )
      expect(existsSync(join(componentsRoot, folder, 'body.tsx')), folder).toBe(true)
    }

    const registry = read('src/widgets/registry.ts')
    expect(registry).toContain("'./components/*/widget.config.ts'")
    expect(registry).not.toMatch(/import\s+[^;]+\s+from\s+['"]\.\/components\//)
  })
})

describe('Git 提交测试门禁', { timeout: gitIntegrationTimeout }, () => {
  it('dev 分支执行 npm test 后才允许提交', () => {
    const repository = createHookRepository()
    const result = runHook(repository)

    expect(result.status, result.stderr).toBe(0)
    expect(npmCalls(repository)).toEqual(['test'])
  })

  it('npm test 失败时拒绝 dev 提交', () => {
    const repository = createHookRepository()
    const result = runHook(repository, { npmExit: 1 })

    expect(result.status).not.toBe(0)
    expect(npmCalls(repository)).toEqual(['test'])
    expect(result.stderr).toContain('测试')
  })

  it('发布脚本验证同一代码树后，内部提交复用本次测试结果', () => {
    const repository = createHookRepository()
    writeFileSync(join(repository.cwd, 'README.md'), '# verified release\n')
    execFileSync('git', ['add', 'README.md'], {
      cwd: repository.cwd,
      env: isolatedGitEnvironment(),
      stdio: 'pipe',
    })
    const verifiedTree = git(repository.cwd, 'write-tree')

    const result = runHook(repository, { verifiedTree })

    expect(result.status, result.stderr).toBe(0)
    expect(npmCalls(repository)).toEqual([])
    expect(result.stdout).toContain('复用发布脚本对同一代码树的完整验证结果')
  })

  it('验证结果与待提交代码树不一致时拒绝提交且不退化为跳过门禁', () => {
    const repository = createHookRepository()
    writeFileSync(join(repository.cwd, 'README.md'), '# changed after verify\n')
    execFileSync('git', ['add', 'README.md'], {
      cwd: repository.cwd,
      env: isolatedGitEnvironment(),
      stdio: 'pipe',
    })
    const differentTree = git(repository.cwd, 'rev-parse', 'HEAD^{tree}')

    const result = runHook(repository, { verifiedTree: differentTree })

    expect(result.status).not.toBe(0)
    expect(npmCalls(repository)).toEqual([])
    expect(result.stderr).toContain('完整验证结果与当前待提交内容不一致')
  })

  it('发布脚本授权的 main 合并同样执行 npm test', () => {
    const repository = createHookRepository()
    execFileSync('git', ['switch', '-c', 'main'], {
      cwd: repository.cwd,
      env: isolatedGitEnvironment(),
      stdio: 'pipe',
    })
    const head = execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: repository.cwd,
      env: isolatedGitEnvironment(),
      encoding: 'utf8',
      stdio: 'pipe',
    }).trim()
    writeFileSync(join(repository.cwd, '.git', 'MERGE_HEAD'), `${head}\n`)

    const result = runHook(repository, { allowMainCommit: true })

    expect(result.status, result.stderr).toBe(0)
    expect(npmCalls(repository)).toEqual(['test'])
  })

  it('提交、信息与推送 hooks 均已安装且具备执行权限', () => {
    for (const hook of ['pre-commit', 'commit-msg', 'pre-push']) {
      const path = join(root, '.githooks', hook)
      expect(existsSync(path), hook).toBe(true)
      expect(statSync(path).mode & 0o111, hook).not.toBe(0)
    }
    expect(read('.githooks/commit-msg')).toContain('scripts/commit-message.mjs')
  })
})

describe('发布 Tag 推送门禁', { timeout: gitIntegrationTimeout }, () => {
  it('版本未提升时允许原子推送 main 与 dev', () => {
    const repository = createPrePushRepository('3.0.0', '3.0.0')
    const result = runPrePush(repository, [
      pushLine('refs/heads/main', repository.headOid, 'refs/heads/main', repository.baseOid),
      pushLine('refs/heads/dev', repository.headOid, 'refs/heads/dev', repository.baseOid),
    ])

    expect(result.status, result.stderr).toBe(0)
  })

  it('版本提升但未携带 Tag 时拒绝推送', () => {
    const repository = createPrePushRepository()
    const result = runPrePush(repository, [
      pushLine('refs/heads/main', repository.headOid, 'refs/heads/main', repository.baseOid),
      pushLine('refs/heads/dev', repository.headOid, 'refs/heads/dev', repository.baseOid),
    ])

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('Tag')
  })

  it('未同步远程 dev 时拒绝发布', () => {
    const repository = createPrePushRepository()
    const result = runPrePush(repository, [
      pushLine('refs/heads/main', repository.headOid, 'refs/heads/main', repository.baseOid),
    ])

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('dev')
  })

  it('拒绝 main 与 dev 版本不一致的发布', () => {
    const repository = createPrePushRepository()
    execFileSync('git', ['tag', '-a', 'v3.0.1', '-m', '发布 v3.0.1', repository.headOid], {
      cwd: repository.cwd,
      env: isolatedGitEnvironment(),
      stdio: 'pipe',
    })
    const tagOid = git(repository.cwd, 'rev-parse', 'v3.0.1')
    const result = runPrePush(repository, [
      pushLine('refs/heads/main', repository.headOid, 'refs/heads/main', repository.baseOid),
      pushLine('refs/heads/dev', repository.baseOid, 'refs/heads/dev', repository.baseOid),
      pushLine('refs/tags/v3.0.1', tagOid, 'refs/tags/v3.0.1', zeroOid),
    ])

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('不一致')
  })

  it('允许 main 与指向同一提交的注释 Tag 一起推送', () => {
    const repository = createPrePushRepository()
    execFileSync('git', ['tag', '-a', 'v3.0.1', '-m', '发布 v3.0.1', repository.headOid], {
      cwd: repository.cwd,
      env: isolatedGitEnvironment(),
      stdio: 'pipe',
    })
    const tagOid = git(repository.cwd, 'rev-parse', 'v3.0.1')
    const result = runPrePush(repository, [
      pushLine('refs/heads/main', repository.headOid, 'refs/heads/main', repository.baseOid),
      pushLine('refs/heads/dev', repository.headOid, 'refs/heads/dev', repository.baseOid),
      pushLine('refs/tags/v3.0.1', tagOid, 'refs/tags/v3.0.1', zeroOid),
    ])

    expect(result.status, result.stderr).toBe(0)
  })

  it('拒绝落后于 main 的 dev，即使两边版本一致', () => {
    const repository = createPrePushRepository()
    git(repository.cwd, 'switch', '-c', 'dev-behind', repository.baseOid)
    writeFileSync(
      join(repository.cwd, 'package.json'),
      `${JSON.stringify({ name: 'fixture', private: true, version: '3.0.1' }, null, 2)}\n`,
    )
    execFileSync('git', ['add', 'package.json'], {
      cwd: repository.cwd,
      env: isolatedGitEnvironment(),
      stdio: 'pipe',
    })
    execFileSync('git', ['commit', '-m', 'test: 构造落后 dev'], {
      cwd: repository.cwd,
      env: isolatedGitEnvironment(),
      stdio: 'pipe',
    })
    const behindOid = git(repository.cwd, 'rev-parse', 'HEAD')
    git(repository.cwd, 'branch', '-f', 'dev', behindOid)
    git(repository.cwd, 'switch', 'main')
    git(repository.cwd, 'reset', '--hard', behindOid)
    execFileSync('git', ['commit', '--allow-empty', '-m', 'test: main 前进一个提交'], {
      cwd: repository.cwd,
      env: isolatedGitEnvironment(),
      stdio: 'pipe',
    })
    const mainOid = git(repository.cwd, 'rev-parse', 'HEAD')

    execFileSync(
      'git',
      ['tag', '-a', 'v3.0.1', '-m', '发布 v3.0.1', mainOid],
      {
        cwd: repository.cwd,
        env: isolatedGitEnvironment(),
        stdio: 'pipe',
      },
    )
    const tagOid = git(repository.cwd, 'rev-parse', 'v3.0.1')
    const result = runPrePush(repository, [
      pushLine('refs/heads/main', mainOid, 'refs/heads/main', repository.baseOid),
      pushLine('refs/heads/dev', behindOid, 'refs/heads/dev', repository.baseOid),
      pushLine('refs/tags/v3.0.1', tagOid, 'refs/tags/v3.0.1', zeroOid),
    ])

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('同一个发布合并提交')
  })

  it('拒绝指向其他提交的发布 Tag', () => {
    const repository = createPrePushRepository()
    execFileSync('git', ['tag', '-a', 'v3.0.1', '-m', '错误 Tag', repository.baseOid], {
      cwd: repository.cwd,
      env: isolatedGitEnvironment(),
      stdio: 'pipe',
    })
    const tagOid = git(repository.cwd, 'rev-parse', 'v3.0.1')
    const result = runPrePush(repository, [
      pushLine('refs/heads/main', repository.headOid, 'refs/heads/main', repository.baseOid),
      pushLine('refs/heads/dev', repository.headOid, 'refs/heads/dev', repository.baseOid),
      pushLine('refs/tags/v3.0.1', tagOid, 'refs/tags/v3.0.1', zeroOid),
    ])

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('指向')
  })

  it('拒绝与 package.json 版本不匹配的 Tag 名称', () => {
    const repository = createPrePushRepository()
    execFileSync('git', ['tag', '-a', 'v9.9.9', '-m', '错误版本', repository.headOid], {
      cwd: repository.cwd,
      env: isolatedGitEnvironment(),
      stdio: 'pipe',
    })
    const tagOid = git(repository.cwd, 'rev-parse', 'v9.9.9')
    const result = runPrePush(repository, [
      pushLine('refs/heads/main', repository.headOid, 'refs/heads/main', repository.baseOid),
      pushLine('refs/heads/dev', repository.headOid, 'refs/heads/dev', repository.baseOid),
      pushLine('refs/tags/v9.9.9', tagOid, 'refs/tags/v9.9.9', zeroOid),
    ])

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('不匹配')
  })
})

describe('日常 dev 推送门禁', { timeout: gitIntegrationTimeout }, () => {
  it('允许在 dev 分支快进推送到 origin/dev', () => {
    const repository = createPrePushRepository()
    git(repository.cwd, 'switch', 'dev')
    const result = runPrePush(
      repository,
      [
        pushLine(
          'refs/heads/dev',
          repository.headOid,
          'refs/heads/dev',
          repository.baseOid,
        ),
      ],
      { allowRelease: false },
    )

    expect(result.status, result.stderr).toBe(0)
  })

  it('拒绝从 main 分支直接推送 main', () => {
    const repository = createPrePushRepository('3.0.0', '3.0.0')
    const result = runPrePush(
      repository,
      [
        pushLine(
          'refs/heads/main',
          repository.headOid,
          'refs/heads/main',
          repository.baseOid,
        ),
      ],
      { allowRelease: false },
    )

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('dev')
  })

  it('拒绝从 dev 把本地分支推送到远程 main', () => {
    const repository = createPrePushRepository()
    git(repository.cwd, 'switch', 'dev')
    const result = runPrePush(
      repository,
      [
        pushLine(
          'refs/heads/dev',
          repository.headOid,
          'refs/heads/main',
          repository.baseOid,
        ),
      ],
      { allowRelease: false },
    )

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('origin/dev')
  })

  it('拒绝普通 dev 推送夹带 Tag', () => {
    const repository = createPrePushRepository()
    git(repository.cwd, 'switch', 'dev')
    execFileSync(
      'git',
      ['tag', '-a', 'v3.0.1', '-m', '发布 v3.0.1', repository.headOid],
      {
        cwd: repository.cwd,
        env: isolatedGitEnvironment(),
        stdio: 'pipe',
      },
    )
    const tagOid = git(repository.cwd, 'rev-parse', 'v3.0.1')
    const result = runPrePush(
      repository,
      [
        pushLine(
          'refs/heads/dev',
          repository.headOid,
          'refs/heads/dev',
          repository.baseOid,
        ),
        pushLine('refs/tags/v3.0.1', tagOid, 'refs/tags/v3.0.1', zeroOid),
      ],
      { allowRelease: false },
    )

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('origin/dev')
  })

  it('拒绝非快进覆盖远程 dev', () => {
    const repository = createPrePushRepository()
    git(repository.cwd, 'switch', 'dev')
    const result = runPrePush(
      repository,
      [
        pushLine(
          'refs/heads/dev',
          repository.baseOid,
          'refs/heads/dev',
          repository.headOid,
        ),
      ],
      { allowRelease: false },
    )

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('快进')
  })
})
