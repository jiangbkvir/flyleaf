import { readFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export const ALLOWED_COMMIT_TYPES = Object.freeze([
  'feat',
  'fix',
  'docs',
  'style',
  'refactor',
  'perf',
  'test',
  'build',
  'ci',
  'chore',
  'revert',
])

const ALLOWED_TYPE_SET = new Set(ALLOWED_COMMIT_TYPES)
const HEADER_PATTERN =
  /^(?<type>[a-z]+)(?:\((?<scope>[^()\s]+)\))?(?<breaking>!)?: (?<subject>\S.*)$/u
const CHINESE_START_PATTERN = /^\p{Script=Han}/u

export const COMMIT_MESSAGE_GUIDE = `格式：<type>(<scope>)!: 中文描述
允许 type：${ALLOWED_COMMIT_TYPES.join('、')}
示例：
  feat(settings): 重新设计关于模块
  fix: 修复移动端搜索框布局
  chore(release): 发布 v3.1.0
要求：
  - 标题必须使用 Conventional Commits，并用中文描述改动。
  - 中文描述必须以汉字开头；代码、命令、版本号等技术内容可保留英文。
  - type 使用英文小写，scope 可省略，冒号后必须有一个空格。
  - 正文页脚可选；需要编写时同样使用中文说明，技术标识可保留英文。`

export function extractCommitHeader(message) {
  const line = String(message)
    .split(/\r?\n/u)
    .find((item) => item.trim() !== '' && !item.startsWith('#'))

  return line?.trim() ?? ''
}

export function validateCommitMessage(message) {
  const header = extractCommitHeader(message)
  if (!header) {
    return {
      valid: false,
      header,
      errors: ['提交信息标题不能为空'],
    }
  }

  const match = HEADER_PATTERN.exec(header)
  if (!match?.groups) {
    return {
      valid: false,
      header,
      errors: ['标题不符合 Conventional Commits 格式'],
    }
  }

  const type = match.groups.type
  const scope = match.groups.scope ?? null
  const subject = match.groups.subject
  const errors = []

  if (!ALLOWED_TYPE_SET.has(type)) {
    errors.push(`不支持的 type「${type}」`)
  }
  if (!CHINESE_START_PATTERN.test(subject)) {
    errors.push('冒号后的描述必须以中文汉字开头')
  }

  return {
    valid: errors.length === 0,
    header,
    type,
    scope,
    breaking: match.groups.breaking === '!',
    subject,
    errors,
  }
}

function main() {
  const messageFile = process.argv[2]
  if (!messageFile) {
    process.stderr.write('用法：node scripts/commit-message.mjs <commit-msg-file>\n')
    process.exitCode = 2
    return
  }

  let message
  try {
    message = readFileSync(messageFile, 'utf8')
  } catch (error) {
    process.stderr.write(`无法读取提交信息文件：${error.message}\n`)
    process.exitCode = 2
    return
  }

  const result = validateCommitMessage(message)
  if (result.valid) return

  process.stderr.write(
    `提交被拒绝：${result.errors.join('；')}。\n\n${COMMIT_MESSAGE_GUIDE}\n`,
  )
  process.exitCode = 1
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main()
}
