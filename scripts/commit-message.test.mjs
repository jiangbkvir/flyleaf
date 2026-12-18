import { describe, expect, it } from 'vitest'
import {
  extractCommitHeader,
  validateCommitMessage,
} from './commit-message.mjs'

describe('中文 Conventional Commits 校验', () => {
  it.each([
    'feat(settings): 重新设计关于模块',
    'fix: 修复移动端搜索框布局',
    'docs: 更新开发规范',
    'refactor(worker): 重构账户同步逻辑',
    'chore(release): 发布 v3.1.0',
    'feat(api)!: 调整公开主页数据格式',
  ])('接受规范提交：%s', (message) => {
    expect(validateCommitMessage(message)).toMatchObject({ valid: true, errors: [] })
  })

  it.each([
    ['feat: redesign about section', '中文汉字开头'],
    ['update: 更新关于模块', '不支持的 type'],
    ['修复关于模块', 'Conventional Commits 格式'],
    ['feat:重新设计关于模块', 'Conventional Commits 格式'],
    ['feat(): 重新设计关于模块', 'Conventional Commits 格式'],
    ["Merge branch 'dev'", 'Conventional Commits 格式'],
  ])('拒绝不合规提交：%s', (message, expectedError) => {
    const result = validateCommitMessage(message)
    expect(result.valid).toBe(false)
    expect(result.errors.join('；')).toContain(expectedError)
  })

  it('只校验首个有效标题，兼容正文、页脚与 Git 注释', () => {
    const message = [
      'fix(settings): 修复关于模块链接',
      '',
      '补充 GitHub 与 Chrome 应用商店入口。',
      '',
      'Refs: #123',
      '# 这行是 Git 注释',
    ].join('\n')

    expect(extractCommitHeader(message)).toBe('fix(settings): 修复关于模块链接')
    expect(validateCommitMessage(message)).toMatchObject({
      valid: true,
      type: 'fix',
      scope: 'settings',
      subject: '修复关于模块链接',
    })
  })
})
