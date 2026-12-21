import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()

function read(relativePath: string): string {
  return readFileSync(join(root, relativePath), 'utf8')
}

function jobBlock(workflow: string, jobId: string): string {
  const lines = workflow.split('\n')
  const start = lines.findIndex((line) => line === `  ${jobId}:`)
  if (start === -1) throw new Error(`找不到 Job：${jobId}`)

  let end = lines.length
  for (let index = start + 1; index < lines.length; index += 1) {
    if (/^ {2}[a-z0-9_]+:$/u.test(lines[index])) {
      end = index
      break
    }
  }
  return lines.slice(start, end).join('\n')
}

describe('开发 CI Job 契约', () => {
  const workflow = read('.github/workflows/ci.yml')

  it('不因 dev 推送自动触发，避免与 main Release 重复运行', () => {
    const triggerBlock = workflow.slice(
      workflow.indexOf('on:'),
      workflow.indexOf('permissions:'),
    )

    expect(triggerBlock).not.toContain('push:')
    expect(triggerBlock).toContain('pull_request:')
    expect(triggerBlock).toContain('workflow_dispatch:')
  })

  it('artifact Action 使用 Node.js 24 运行时主版本', () => {
    for (const path of ['.github/workflows/ci.yml', '.github/workflows/release.yml']) {
      const content = read(path)
      expect(content, path).not.toMatch(
        /uses:\s+actions\/(?:upload|download)-artifact@v[1-6]\b/u,
      )
    }

    expect(workflow).toContain('actions/upload-artifact@v7')
    expect(workflow).toContain('actions/download-artifact@v8')
  })

  it('拆分展示代码检查、网页构建、扩展构建、资源检查与浏览器回归', () => {
    for (const jobId of [
      'code_check',
      'web_build',
      'extension_build',
      'asset_check',
      'browser_e2e',
    ]) {
      expect(jobBlock(workflow, jobId)).not.toHaveLength(0)
    }

    expect(jobBlock(workflow, 'code_check')).toContain('name: 代码检查')
    expect(jobBlock(workflow, 'web_build')).toContain('name: 网页构建')
    expect(jobBlock(workflow, 'extension_build')).toContain('name: 扩展构建')
    expect(jobBlock(workflow, 'asset_check')).toContain('name: 资源预算与冒烟')
    expect(jobBlock(workflow, 'browser_e2e')).toContain('name: 浏览器端到端')
  })

  it('代码检查覆盖版本、单测、Lint 与 Worker 类型', () => {
    const block = jobBlock(workflow, 'code_check')
    expect(block).toContain('npm run version:check')
    expect(block).toContain('npm test')
    expect(block).toContain('npm run lint')
    expect(block).toContain('npm run typecheck:worker')
  })

  it('构建与资源检查通过 artifact 串接且不读取发布凭据', () => {
    const webBuild = jobBlock(workflow, 'web_build')
    const assetCheck = jobBlock(workflow, 'asset_check')

    expect(webBuild).toContain('name: frontend-web-dist')
    expect(assetCheck).toContain('name: frontend-web-dist')
    expect(assetCheck).toContain('npm run budget:check')
    expect(assetCheck).toContain('npm run smoke')
    expect(workflow).not.toContain('CLOUDFLARE_API_TOKEN')
    expect(workflow).not.toContain('CHROME_WEB_STORE_')
  })

  it('CI 浏览器回归使用单 worker，避免时钟交互争用导致误报', () => {
    expect(read('playwright.config.ts')).toContain(
      'workers: process.env.CI ? 1 : undefined',
    )
  })
})

describe('正式发布 Job 契约', () => {
  const workflow = read('.github/workflows/release.yml')

  it('发布产物统一使用 Node.js 24 的 artifact Action', () => {
    expect(workflow).toContain('actions/upload-artifact@v7')
    expect(workflow).toContain('actions/download-artifact@v8')
  })

  it('移除分散的旧发布 workflow，只保留统一 Release 入口', () => {
    expect(existsSync(join(root, '.github/workflows/deploy.yml'))).toBe(false)
    expect(existsSync(join(root, '.github/workflows/pages.yml'))).toBe(false)
    expect(
      existsSync(join(root, '.github/workflows/chrome-extension-release.yml')),
    ).toBe(false)
    expect(existsSync(join(root, '.github/workflows/release.yml'))).toBe(true)
  })

  it('只由 main 上的 package.json 变化触发，并串行发布', () => {
    expect(workflow).toContain('branches:\n      - main')
    expect(workflow).toContain('paths:\n      - package.json')
    expect(workflow).toContain('group: flyleaf-main-release')
    expect(workflow).toContain('cancel-in-progress: false')
  })

  it('版本严格提升后才进入代码检查', () => {
    const preflight = jobBlock(workflow, 'preflight')
    const codeCheck = jobBlock(workflow, 'code_check')

    expect(preflight).toContain(
      'node scripts/release.mjs should-deploy --base "$BASE_COMMIT"',
    )
    expect(preflight).toContain('tag="v${version}"')
    expect(codeCheck).toContain('needs: preflight')
    expect(codeCheck).toContain("if: needs.preflight.outputs.deploy == 'true'")
    expect(codeCheck).toContain('npm run verify')
  })

  it('Tag 在所有打包和部署之前创建或校验', () => {
    const createTag = jobBlock(workflow, 'create_tag')
    expect(createTag).toContain('name: 创建或校验发布 Tag')
    expect(createTag).toMatch(/needs:\n\s+- code_check\n\s+- preflight/)
    expect(createTag).toContain('contents: write')
    expect(createTag).toContain('/git/tags')
    expect(createTag).toContain('/git/refs')
    expect(createTag).toContain('拒绝将其覆盖')

    for (const jobId of ['package_web', 'package_pages']) {
      const block = jobBlock(workflow, jobId)
      expect(block).toContain('needs: create_tag')
      expect(block).not.toContain('/git/refs')
    }

    const packageExtension = jobBlock(workflow, 'package_extension')
    expect(packageExtension).toMatch(/needs:\n\s+- create_tag\n\s+- preflight/)
  })

  it('引用 Job output 的步骤都声明了直接依赖', () => {
    for (const [jobId, requiredNeeds] of [
      ['create_tag', ['code_check', 'preflight']],
      ['package_extension', ['create_tag', 'preflight']],
      [
        'deploy_gate',
        ['preflight', 'package_web', 'package_pages', 'package_extension'],
      ],
      ['deploy_cloudflare', ['package_web', 'preflight', 'deploy_gate']],
      ['deploy_pages', ['package_pages', 'deploy_gate']],
      [
        'publish_github_release',
        ['package_extension', 'create_tag', 'preflight', 'deploy_gate'],
      ],
      [
        'publish_chrome_store',
        ['package_extension', 'preflight', 'deploy_gate'],
      ],
    ] as const) {
      const block = jobBlock(workflow, jobId)
      for (const dependency of requiredNeeds) {
        expect(block, `${jobId} 应直接依赖 ${dependency}`).toMatch(
          new RegExp(`needs:\\n(?:\\s+- [a-z0-9_]+\\n)*\\s+- ${dependency}\\n`, 'u'),
        )
      }
    }
  })

  it('三个平台分别打包并独立展示发布 Job', () => {
    expect(jobBlock(workflow, 'package_web')).toContain(
      'name: 打包 Cloudflare 网页',
    )
    expect(jobBlock(workflow, 'package_pages')).toContain(
      'VITE_STATIC_MODE: \'true\'',
    )
    expect(jobBlock(workflow, 'package_extension')).toContain(
      'flyleaf-extension-v${VERSION}.zip',
    )

    const deployCloudflare = jobBlock(workflow, 'deploy_cloudflare')
    const deployPages = jobBlock(workflow, 'deploy_pages')
    const publishRelease = jobBlock(workflow, 'publish_github_release')
    const publishStore = jobBlock(workflow, 'publish_chrome_store')

    expect(deployCloudflare).toContain('name: 发布 Cloudflare')
    expect(deployCloudflare).toMatch(
      /needs:\n\s+- package_web\n\s+- preflight\n\s+- deploy_gate/,
    )
    expect(deployPages).toContain('name: 发布 GitHub Pages')
    expect(deployPages).toMatch(/needs:\n\s+- package_pages\n\s+- deploy_gate/)
    expect(publishRelease).toContain('name: 发布 GitHub Release')
    expect(publishRelease).toContain('- package_extension')
    expect(publishRelease).toContain('- preflight')
    expect(publishStore).toContain('name: 发布 Chrome 应用商店')
    expect(publishStore).toMatch(
      /needs:\n\s+- package_extension\n\s+- preflight\n\s+- deploy_gate/,
    )
  })

  it('全部打包成功且 main 版本未前进后才允许部署', () => {
    const gate = jobBlock(workflow, 'deploy_gate')
    expect(gate).toContain('name: 发布门禁')
    expect(gate).toContain('git fetch --no-tags origin main')
    expect(gate).toContain('git merge-base --is-ancestor')
    expect(gate).toContain('git show FETCH_HEAD:package.json')
    expect(gate).toContain('ready=true')
    expect(gate).toContain('ready=false')
    expect(gate).toContain('main 已前进到版本')

    for (const jobId of [
      'deploy_cloudflare',
      'deploy_pages',
      'publish_github_release',
      'publish_chrome_store',
    ]) {
      expect(jobBlock(workflow, jobId), jobId).toContain(
        "if: needs.deploy_gate.outputs.ready == 'true'",
      )
    }
  })

  it('商店凭据缺失时只跳过商店步骤，不影响其他发布', () => {
    const publishStore = jobBlock(workflow, 'publish_chrome_store')
    expect(publishStore).toContain('configured=false')
    expect(publishStore).toContain(
      "if: steps.store_config.outputs.configured == 'true'",
    )
    expect(publishStore).toContain('CHROME_WEB_STORE_REFRESH_TOKEN')
    expect(publishStore).toContain(':publish')
  })

  it('上传最新包前先撤销旧的待审核提交', () => {
    const publishStore = jobBlock(workflow, 'publish_chrome_store')
    const checkoutIndex = publishStore.indexOf('uses: actions/checkout@v5')
    const cancelIndex = publishStore.indexOf(
      'node scripts/chrome-store/cancel-pending.mjs',
    )
    const uploadIndex = publishStore.indexOf(':upload')

    expect(checkoutIndex).toBeGreaterThan(-1)
    expect(checkoutIndex).toBeLessThan(cancelIndex)
    expect(cancelIndex).toBeGreaterThan(-1)
    expect(uploadIndex).toBeGreaterThan(cancelIndex)
    expect(publishStore).toContain(
      'CHROME_WEB_STORE_ACCESS_TOKEN="$access_token"',
    )
    expect(publishStore).toContain('unset CHROME_WEB_STORE_ACCESS_TOKEN')
  })

  it('商店元数据不完整时给出明确的排查提示', () => {
    const publishStore = jobBlock(workflow, 'publish_chrome_store')
    expect(publishStore).toContain(
      ".error.code == \"INVALID_ITEM_METADATA\"",
    )
    expect(publishStore).toContain('条目元数据不完整')
    expect(publishStore).toContain('隐私权')
    expect(publishStore).toContain('与旧版本审核无关')
  })
})
