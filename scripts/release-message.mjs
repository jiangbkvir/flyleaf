import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseVersion } from './release.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const defaultMaxTitleLength = 100
const conventionalCommitPattern =
  /^(?<type>[a-z]+)(?:\([^()\s]+\))?!?: (?<description>\S.*)$/u
const generatedReleasePatterns = [
  /^chore\(release\): 发布 v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/u,
  /^chore\(release\): 合并 dev 分支（v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)）$/u,
]
const priorityByType = new Map(
  Object.entries({
    feat: 0, fix: 1, revert: 1, perf: 2, refactor: 3, style: 4,
    docs: 5, test: 6, build: 7, ci: 8, chore: 9,
  }),
)
const gitLocationVariables = [
  'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_COMMON_DIR', 'GIT_DIR', 'GIT_INDEX_FILE',
  'GIT_NAMESPACE', 'GIT_OBJECT_DIRECTORY', 'GIT_PREFIX', 'GIT_QUARANTINE_PATH',
  'GIT_WORK_TREE',
]

function isolatedGitEnvironment() {
  const env = { ...process.env }
  for (const key of gitLocationVariables) delete env[key]
  return env
}

function normalizeSubject(subject) {
  return String(subject ?? '')
    .replace(/[\u0000-\u001f\u007f]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
}

function codePointLength(value) {
  return Array.from(value).length
}

function truncate(value, length) {
  return Array.from(value).slice(0, Math.max(0, length)).join('').trimEnd()
}

export function extractCommitDescription(subject) {
  const normalized = normalizeSubject(subject)
  if (!normalized) return ''
  const match = conventionalCommitPattern.exec(normalized)
  return normalizeSubject(match?.groups?.description ?? normalized)
}

export function isGeneratedReleaseCommit(subject) {
  const normalized = normalizeSubject(subject)
  return generatedReleasePatterns.some((pattern) => pattern.test(normalized))
}

function selectHighlights(commits) {
  const ranked = commits
    .map((subject, order) => {
      const match = conventionalCommitPattern.exec(subject)
      const type = match?.groups?.type ?? ''
      return {
        order,
        description: extractCommitDescription(subject),
        priority: priorityByType.get(type) ?? 50,
      }
    })
    .filter((item) => item.description)
    .sort((left, right) => left.priority - right.priority || left.order - right.order)

  const selected = []
  const seen = new Set()
  for (const item of ranked) {
    if (seen.has(item.description)) continue
    seen.add(item.description)
    selected.push(item)
    if (selected.length === 2) break
  }

  return selected
    .sort((left, right) => left.order - right.order)
    .map((item) => item.description)
}

function buildTitle(commits, { mode, version, maxTitleLength }) {
  const basePrefix =
    mode === 'docs'
      ? 'chore: 合并文档更新'
      : `chore(release): 发布 v${parseVersion(version)}`
  if (commits.length === 0) return basePrefix

  const prefix = `${basePrefix}：`
  const count = commits.length
  const suffix = count > 1 ? `等 ${count} 项更新` : ''
  const highlights = selectHighlights(commits)

  if (highlights.length >= 2) {
    const paired = `${highlights[0]}、${highlights[1]}`
    const candidate = count > 2 ? `${paired}${suffix}` : paired
    if (codePointLength(prefix + candidate) <= maxTitleLength) {
      return prefix + candidate
    }
  }

  const primary = highlights[0]
  if (!primary) return basePrefix
  const primaryCandidate = count > 1 ? `${primary}${suffix}` : primary
  if (codePointLength(prefix + primaryCandidate) <= maxTitleLength) {
    return prefix + primaryCandidate
  }

  const clippedLength = maxTitleLength - codePointLength(prefix) - codePointLength(suffix) - 1
  if (clippedLength > 0) {
    return `${prefix}${truncate(primary, clippedLength)}…${suffix}`
  }
  return basePrefix
}

export function buildMergeMessage({
  commits,
  version,
  mode = 'release',
  maxTitleLength = defaultMaxTitleLength,
}) {
  if (!['release', 'docs'].includes(mode)) {
    throw new Error(`未知合并说明模式：${mode}`)
  }
  if (!Number.isInteger(maxTitleLength) || maxTitleLength < 1) {
    throw new Error('合并标题长度上限必须是正整数')
  }

  const normalized = commits
    .map(normalizeSubject)
    .filter((subject) => subject && !isGeneratedReleaseCommit(subject))
  const title = buildTitle(normalized, { mode, version, maxTitleLength })
  const summary =
    mode === 'docs'
      ? normalized.length > 0
        ? `本次合并包含以下 ${normalized.length} 项文档更新：`
        : '本次合并仅包含文档变更。'
      : normalized.length > 0
        ? `本次发布包含以下 ${normalized.length} 项更新：`
        : '本次发布包含版本升级。'

  if (normalized.length === 0) return `${title}\n\n${summary}`
  return `${title}\n\n${summary}\n${normalized.map((subject) => `- ${subject}`).join('\n')}`
}

export function commitSubjects(rootDir, base, head = 'HEAD') {
  if (!base) throw new Error('缺少用于生成合并说明的 base 引用')
  if (!head) throw new Error('缺少用于生成合并说明的 head 引用')
  const output = execFileSync(
    'git',
    [
      'log',
      '--no-merges',
      '--topo-order',
      '--reverse',
      '--format=%s',
      `${base}..${head}`,
    ],
    {
      cwd: rootDir,
      env: isolatedGitEnvironment(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
  return output
    .split(/\r?\n/u)
    .map((subject) => subject.trim())
    .filter(Boolean)
}

export function mergeMessageFromGit(
  rootDir,
  { base, head = 'HEAD', version, mode = 'release', maxTitleLength },
) {
  return buildMergeMessage({
    commits: commitSubjects(rootDir, base, head),
    version,
    mode,
    maxTitleLength,
  })
}

function parseOptions(args) {
  const options = { head: 'HEAD', mode: 'release' }
  const names = new Map([
    ['--base', 'base'],
    ['--head', 'head'],
    ['--version', 'version'],
    ['--mode', 'mode'],
    ['--max-title-length', 'maxTitleLength'],
  ])

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index]
    const separator = argument.indexOf('=')
    const name = separator === -1 ? argument : argument.slice(0, separator)
    const key = names.get(name)
    if (!key) throw new Error(`未知参数：${name}`)
    let value
    if (separator === -1) {
      index += 1
      value = args[index]
    } else {
      value = argument.slice(separator + 1)
    }
    if (!value) throw new Error(`缺少参数 ${name} 的值`)
    options[key] = key === 'maxTitleLength' ? Number(value) : value
  }
  if (!options.base) throw new Error('缺少参数 --base')
  if (options.mode === 'release' && !options.version) {
    throw new Error('发布合并说明缺少参数 --version')
  }
  return options
}

function printHelp() {
  console.log(`用法：
  node scripts/release-message.mjs --base <git-ref> [--head <git-ref>] \\
    --mode <release|docs> [--version X.Y.Z] [--max-title-length 100]`)
}

function main(args) {
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    printHelp()
    return
  }
  const options = parseOptions(args)
  const message = mergeMessageFromGit(root, options)
  process.stdout.write(`${message}\n`)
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
