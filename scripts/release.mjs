import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/u
const zeroVersion = '0.0.0'
const documentationPaths = new Set([
  'README.md',
  'README.zh-CN.md',
  'AI_CODING.md',
  'AGENTS.md',
])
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

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

function writeJson(file, value) {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

function git(args, cwd, encoding = 'utf8') {
  return execFileSync('git', args, {
    cwd,
    env: isolatedGitEnvironment(),
    encoding,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

export function parseVersion(value) {
  const version = typeof value === 'string' ? value.trim() : ''
  const match = versionPattern.exec(version)
  if (!match) {
    throw new Error(`版本号必须是 Chrome 兼容的 X.Y.Z 格式：${String(value)}`)
  }

  const parts = match.slice(1).map(Number)
  if (parts.some((part) => part > 65535)) {
    throw new Error(`版本号每一段必须在 0 到 65535 之间：${version}`)
  }

  return version
}

export function compareVersions(left, right) {
  const leftParts = parseVersion(left).split('.').map(Number)
  const rightParts = parseVersion(right).split('.').map(Number)
  for (let index = 0; index < 3; index += 1) {
    if (leftParts[index] !== rightParts[index]) {
      return leftParts[index] > rightParts[index] ? 1 : -1
    }
  }
  return 0
}

export function bumpVersion(currentVersion, target) {
  const current = parseVersion(currentVersion)
  if (!['patch', 'minor', 'major'].includes(target)) {
    const next = parseVersion(target)
    if (compareVersions(next, current) <= 0) {
      throw new Error(`新版本 ${next} 必须严格大于当前版本 ${current}`)
    }
    return next
  }

  const [major, minor, patch] = current.split('.').map(Number)
  const next =
    target === 'major'
      ? `${major + 1}.0.0`
      : target === 'minor'
        ? `${major}.${minor + 1}.0`
        : `${major}.${minor}.${patch + 1}`
  return parseVersion(next)
}

export function readPackageVersion(rootDir = root) {
  const packageFile = path.join(rootDir, 'package.json')
  const version = readJson(packageFile).version
  return parseVersion(version)
}

export function validateProjectVersion(rootDir = root) {
  const packageFile = path.join(rootDir, 'package.json')
  const lockFile = path.join(rootDir, 'package-lock.json')
  const version = readPackageVersion(rootDir)
  const lock = readJson(lockFile)

  if (lock.version !== version) {
    throw new Error(`package-lock.json 版本 ${String(lock.version)} 与 package.json 版本 ${version} 不一致`)
  }
  if (lock.packages?.['']?.version !== version) {
    throw new Error(
      `package-lock.json 根包版本 ${String(lock.packages?.['']?.version)} 与 package.json 版本 ${version} 不一致`,
    )
  }
  return version
}

export function bumpProjectVersion(target, rootDir = root) {
  const packageFile = path.join(rootDir, 'package.json')
  const lockFile = path.join(rootDir, 'package-lock.json')
  const packageJson = readJson(packageFile)
  const lock = readJson(lockFile)
  const next = bumpVersion(packageJson.version, target)

  packageJson.version = next
  lock.version = next
  if (lock.packages?.['']) {
    lock.packages[''].version = next
  }

  writeJson(packageFile, packageJson)
  writeJson(lockFile, lock)
  validateProjectVersion(rootDir)
  return next
}

export function isDocumentationOnly(files) {
  return (
    files.length > 0 &&
    files.every((file) => documentationPaths.has(file) || file.startsWith('docs/'))
  )
}

export function changedFiles(rootDir, base) {
  if (!base) throw new Error('缺少用于比较的 base 引用')
  const output = git(['diff', '--no-renames', '--name-only', `${base}...HEAD`], rootDir).trim()
  return output ? output.split('\n').filter(Boolean) : []
}

export function classifyChanges(rootDir, base) {
  const files = changedFiles(rootDir, base)
  if (files.length === 0) throw new Error(`相对 ${base} 没有可合并的变更`)
  return isDocumentationOnly(files) ? 'docs-only' : 'deployable'
}

function isZeroHash(ref) {
  return /^0{40}$/u.test(ref)
}

export function previousPackageVersion(rootDir, base) {
  if (!base) throw new Error('缺少用于比较的 base 引用')
  if (isZeroHash(base)) return zeroVersion

  git(['rev-parse', '--verify', `${base}^{commit}`], rootDir)
  const packageEntry = git(['ls-tree', '--name-only', base, '--', 'package.json'], rootDir).trim()
  if (!packageEntry) return zeroVersion

  const packageSource = git(['show', `${base}:package.json`], rootDir)
  return parseVersion(JSON.parse(packageSource).version)
}

export function shouldDeploy(rootDir, base) {
  const current = readPackageVersion(rootDir)
  const previous = previousPackageVersion(rootDir, base)
  const comparison = compareVersions(current, previous)
  if (comparison < 0) {
    throw new Error(`当前版本 ${current} 低于 ${base} 的版本 ${previous}`)
  }
  return comparison > 0
}

function optionValue(args, name) {
  const index = args.indexOf(name)
  if (index === -1 || !args[index + 1]) {
    throw new Error(`缺少参数 ${name}`)
  }
  return args[index + 1]
}

function printHelp() {
  console.log(`用法：
  node scripts/release.mjs version
  node scripts/release.mjs validate
  node scripts/release.mjs bump <patch|minor|major|X.Y.Z>
  node scripts/release.mjs classify --base <git-ref>
  node scripts/release.mjs should-deploy --base <git-ref>`)
}

function main(args) {
  const [command, ...rest] = args
  if (!command || command === '--help' || command === '-h') {
    printHelp()
    return
  }

  switch (command) {
    case 'version':
      console.log(readPackageVersion())
      return
    case 'validate':
      console.log(`版本校验通过：${validateProjectVersion()}`)
      return
    case 'bump': {
      const target = rest[0]
      if (!target) throw new Error('缺少版本升级目标')
      console.log(bumpProjectVersion(target))
      return
    }
    case 'classify':
      console.log(classifyChanges(root, optionValue(rest, '--base')))
      return
    case 'should-deploy':
      console.log(shouldDeploy(root, optionValue(rest, '--base')) ? 'true' : 'false')
      return
    default:
      throw new Error(`未知命令：${command}`)
  }
}

const entry = process.argv[1] ? path.resolve(process.argv[1]) : ''
if (entry === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
