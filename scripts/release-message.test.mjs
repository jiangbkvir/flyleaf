// @vitest-environment node

import { describe, expect, it } from 'vitest'
import { validateCommitMessage } from './commit-message.mjs'
import {
  buildMergeMessage,
  extractCommitDescription,
  isGeneratedReleaseCommit,
} from './release-message.mjs'

describe('发布合并说明', () => {
  it('从 Conventional Commit 中提取中文描述并忽略自动版本提交', () => {
    expect(extractCommitDescription('fix(release): 修正壁纸上传路径')).toBe(
      '修正壁纸上传路径',
    )
    expect(extractCommitDescription('feat!: 重构设置页')).toBe('重构设置页')
    expect(extractCommitDescription('旧版提交标题')).toBe('旧版提交标题')
    expect(isGeneratedReleaseCommit('chore(release): 发布 v3.0.4')).toBe(true)
    expect(
      isGeneratedReleaseCommit('chore(release): 合并 dev 分支（v3.0.3）'),
    ).toBe(true)
    expect(isGeneratedReleaseCommit('fix: 修复问题')).toBe(false)
  })

  it('单条更新使用具体描述作为发布标题', () => {
    const message = buildMergeMessage({
      version: '3.0.3',
      commits: [
        'fix(release): 修正动态壁纸的 R2 上传桶路径',
        'chore(release): 发布 v3.0.3',
      ],
    })

    expect(message).toBe(
      [
        'chore(release): 发布 v3.0.3：修正动态壁纸的 R2 上传桶路径',
        '',
        '本次发布包含以下 1 项更新：',
        '- fix(release): 修正动态壁纸的 R2 上传桶路径',
      ].join('\n'),
    )
    expect(message).not.toContain('合并 dev 分支')
    expect(validateCommitMessage(message).valid).toBe(true)
  })

  it('多条更新优先提炼功能与修复，并在正文保留完整提交清单', () => {
    const message = buildMergeMessage({
      version: '3.0.2',
      commits: [
        'test(e2e): 固定 CI 浏览器回归单 worker',
        'feat(admin-notes): 增加管理员留言板与离线缓存',
        'refactor(settings): 统一设置页分组与交互样式',
        'fix(admin-notes): 统一留言写操作限流',
        'chore(release): 发布 v3.0.2',
      ],
    })

    const lines = message.split('\n')
    expect(lines[0]).toBe(
      'chore(release): 发布 v3.0.2：增加管理员留言板与离线缓存、统一留言写操作限流等 4 项更新',
    )
    expect(lines.slice(2)).toEqual([
      '本次发布包含以下 4 项更新：',
      '- test(e2e): 固定 CI 浏览器回归单 worker',
      '- feat(admin-notes): 增加管理员留言板与离线缓存',
      '- refactor(settings): 统一设置页分组与交互样式',
      '- fix(admin-notes): 统一留言写操作限流',
    ])
    expect(message).not.toContain('chore(release): 发布 v3.0.2\n')
    expect(validateCommitMessage(message).valid).toBe(true)
  })

  it('纯文档合并不带版本号并生成独立标题', () => {
    const message = buildMergeMessage({
      version: '3.0.3',
      mode: 'docs',
      commits: [
        'docs: 更新质量门禁说明',
        'docs(release): 补充发布流程说明',
      ],
    })

    expect(message.split('\n')[0]).toBe(
      'chore: 合并文档更新：更新质量门禁说明、补充发布流程说明',
    )
    expect(message).not.toContain('v3.0.3')
    expect(message).toContain('本次合并包含以下 2 项文档更新：')
    expect(validateCommitMessage(message).valid).toBe(true)
  })

  it('纯文档主动升级版本时仍使用正式发布标题', () => {
    const message = buildMergeMessage({
      version: '3.0.7',
      mode: 'release',
      commits: ['docs: 更新部署文档'],
    })

    expect(message.split('\n')[0]).toBe(
      'chore(release): 发布 v3.0.7：更新部署文档',
    )
    expect(message).toContain('本次发布包含以下 1 项更新：')
  })

  it('过长标题会保留一个摘要并截断到上限内', () => {
    const first = '修复一个非常非常非常非常非常非常非常长的导航栏拖拽排序问题'
    const second = '新增一个同样非常非常非常非常非常非常非常长的搜索快捷方式配置'
    const message = buildMergeMessage({
      version: '3.0.5',
      maxTitleLength: 54,
      commits: [`fix: ${first}`, `feat: ${second}`],
    })
    const title = message.split('\n')[0]

    expect(Array.from(title).length).toBeLessThanOrEqual(54)
    expect(title).toMatch(
      /^chore\(release\): 发布 v3\.0\.5：修复一个.*…等 2 项更新$/u,
    )
    expect(validateCommitMessage(message).valid).toBe(true)
  })

  it('没有可提炼的业务提交时使用稳定的回退标题', () => {
    expect(
      buildMergeMessage({
        version: '3.0.6',
        commits: ['chore(release): 发布 v3.0.6'],
      }),
    ).toBe('chore(release): 发布 v3.0.6\n\n本次发布包含版本升级。')
    expect(
      buildMergeMessage({
        mode: 'docs',
        version: '3.0.6',
        commits: [],
      }),
    ).toBe('chore: 合并文档更新\n\n本次合并仅包含文档变更。')
  })
})
