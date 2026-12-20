import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { commitSubjects } from './release-message.mjs'
import { parseVersion, readPackageVersion } from './release.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const generatedTitlePattern =
  /^chore\(release\): 发布 v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/u
const changelogHeadingPattern = /^本次(?:发布|合并)包含以下 \d+ 项(?:更新|文档更新)：$/u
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

function git(rootDir, args) {
  return execFileSync('git', args, {
    cwd: rootDir,
    env: isolatedGitEnvironment(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

function splitCommitMessage(message) {
  const normalized = String(message ?? '').replace(/\r\n/gu, '\n').trim()
  if (!normalized) return { subject: '', body: '' }
  const separator = normalized.indexOf('\n')
  if (separator === -1) return { subject: normalized, body: '' }
  return {
    subject: normalized.slice(0, separator).trim(),
    body: normalized.slice(separator + 1).trim(),
  }
}

export function changelogFromMergeBody(body) {
  const normalized = String(body ?? '')
    .replace(/\r\n/gu, '\n')
    .trim()
  if (!normalized) return ''
  const lines = normalized.split('\n')
  const headingIndex = lines.findIndex((line) =>
    changelogHeadingPattern.test(line.trim()),
  )
  if (headingIndex === -1) return ''
  const changelogLines = lines.slice(headingIndex)
  return changelogLines.join('\n').trim()
}

export function changelogFromCommitSubjects(subjects) {
  const commits = subjects
    .map((subject) => String(subject ?? '').trim())
    .filter((subject) => subject && !generatedTitlePattern.test(subject))
  if (commits.length === 0) return '本次发布包含版本升级。'
  return [
    `本次发布包含以下 ${commits.length} 项更新：`,
    ...commits.map((subject) => `- ${subject}`),
  ].join('\n')
}

export function previousReleaseTag(rootDir, head = 'HEAD', tag = '') {
  const tags = git(rootDir, ['tag', '--merged', head, '--list', 'v[0-9]*', '--sort=-v:refname'])
    .split(/\r?\n/u)
    .map((value) => value.trim())
    .filter((value) => value && value !== tag)
  return tags[0] ?? ''
}

export function loadChangelogFromGit(rootDir, { head = 'HEAD', tag = '' }) {
  const mergeMessage = git(rootDir, ['log', '-1', '--format=%B', head])
  const { subject, body } = splitCommitMessage(mergeMessage)
  const parentLine = git(rootDir, ['rev-list', '--parents', '-n', '1', head]).trim()
  const parentCount = parentLine.split(/\s+/u).filter(Boolean).length - 1
  if (parentCount >= 2) {
    const fromBody = changelogFromMergeBody(body)
    if (fromBody) return fromBody
  }
  if (!generatedTitlePattern.test(subject)) {
    const fromBody = changelogFromMergeBody(body)
    if (fromBody) return fromBody
  }

  const previousTag = previousReleaseTag(rootDir, head, tag)
  if (previousTag) {
    return changelogFromCommitSubjects(commitSubjects(rootDir, previousTag, head))
  }
  return changelogFromCommitSubjects(commitSubjects(rootDir, `${head}^`, head))
}

export function buildReleaseNotes({ version, changelog, archiveName, storeUrl }) {
  parseVersion(version)
  const notes = String(changelog ?? '').trim()
  if (!notes) throw new Error('发布日志不能为空')
  const archive = String(archiveName ?? '').trim()
  if (!archive) throw new Error('缺少扩展安装包名称')
  const listingUrl = String(storeUrl ?? '').trim()

  const lines = [
    '## 本次更新',
    '',
    notes,
    '',
    '### 安装',
    '',
    `- 推荐从 [Chrome 应用商店](${listingUrl}) 安装。`,
    `- 也可以下载 Release 附件 \`${archive}\`，解压后在 \`chrome://extensions\`（Edge 为 \`edge://extensions\`）开启开发者模式，选择「加载已解压的扩展程序」。`,
    '',
    `> 正式发布前已完成质量检查、Tag 校验和扩展构建校验。Chrome Web Store 自动上传与提审仅在商店凭据配置后执行；如旧提交仍在审核，会先撤销旧审核再提交本版本，最终发布取决于 Google 审核结果。`,
  ]

  return `${lines.join('\n')}\n`
}

export function releaseNotesFromGit(rootDir, { version, head = 'HEAD', tag = '', archiveName, storeUrl }) {
  return buildReleaseNotes({
    version,
    changelog: loadChangelogFromGit(rootDir, { head, tag }),
    archiveName,
    storeUrl,
  })
}

function optionValue(args, name) {
  const index = args.indexOf(name)
  if (index === -1 || !args[index + 1]) throw new Error(`缺少参数 ${name}`)
  return args[index + 1]
}

function printHelp() {
  console.log(`用法：
  node scripts/release-notes.mjs --version <X.Y.Z> --archive <文件名> \\
    [--head <git-ref>] [--tag <vX.Y.Z>] [--store-url <URL>] [--output <文件>]`)
}

function main(args) {
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    printHelp()
    return
  }
  const version = args.includes('--version') ? optionValue(args, '--version') : readPackageVersion(root)
  const notes = releaseNotesFromGit(root, {
    version,
    head: args.includes('--head') ? optionValue(args, '--head') : 'HEAD',
    tag: args.includes('--tag') ? optionValue(args, '--tag') : `v${version}`,
    archiveName: optionValue(args, '--archive'),
    storeUrl: args.includes('--store-url')
      ? optionValue(args, '--store-url')
      : 'https://chromewebstore.google.com/detail/kogojngabjhbfjiabciocdlbgimplaab',
  })
  if (args.includes('--output')) {
    const output = path.resolve(root, optionValue(args, '--output'))
    mkdirSync(path.dirname(output), { recursive: true })
    writeFileSync(output, notes)
    return
  }
  process.stdout.write(notes)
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
