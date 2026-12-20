// @vitest-environment node
import { existsSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, extname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

interface DocPair {
  name: string
  en: string
  zh: string
  maxLines?: number
}

interface CodeBlock {
  language: string
  content: string
  startLine: number
}

interface Heading {
  level: number
  text: string
  line: number
}

interface ProseLine {
  text: string
  line: number
}

interface MarkdownScan {
  headings: Heading[]
  codeBlocks: CodeBlock[]
  proseLines: ProseLine[]
  explicitAnchors: string[]
}

interface DocumentLink {
  target: string
  path: string
  fragment: string
  line: number
}

interface PackageManifest {
  scripts?: Record<string, string>
}

const TEST_DIR = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(TEST_DIR, '../..')

const DOC_PAIRS: DocPair[] = [
  {
    name: 'README',
    en: 'README.md',
    zh: 'README.zh-CN.md',
    maxLines: 140,
  },
  {
    name: '使用指南',
    en: 'docs/usage.md',
    zh: 'docs/usage.zh-CN.md',
  },
  {
    name: '部署指南',
    en: 'docs/deployment.md',
    zh: 'docs/deployment.zh-CN.md',
  },
  {
    name: '数据与安全',
    en: 'docs/data-and-security.md',
    zh: 'docs/data-and-security.zh-CN.md',
  },
  {
    name: '开发指南',
    en: 'docs/development.md',
    zh: 'docs/development.zh-CN.md',
  },
]

const README_DOC_TARGETS = [
  'docs/usage.md',
  'docs/deployment.md',
  'docs/data-and-security.md',
  'docs/development.md',
]

const README_SCREENSHOTS = {
  'README.md': [
    'docs/assets/readme/home-en-US.png',
    'docs/assets/readme/tools-en-US.png',
  ],
  'README.zh-CN.md': [
    'docs/assets/readme/home-zh-CN.png',
    'docs/assets/readme/tools-zh-CN.png',
  ],
} as const

const README_COMPATIBILITY_ANCHORS = [
  '使用方式',
  '在线页面',
  '浏览器扩展chrome-edge-chromium',
  '从-chrome-应用商店安装',
  '手动加载打包的扩展',
  '功能',
  '技术栈',
  '扩展小组件',
  '开发与发布流程',
  '本地运行',
  'cloudflare-初始化',
  '1-创建-d1',
  '2-创建-r2',
  '3-执行数据库迁移',
  '4-本地登录-cloudflare',
  '5-部署',
  'github-actions-自动部署',
  'github-pages-静态版',
  'turnstile可选',
  '数据与同步规则',
  '未登录',
  '登录后',
  '公开主页',
  '备份与恢复',
  '可用命令',
  '目录结构',
  '安全说明',
  '首版限制',
  '壁纸与素材',
]

const MARKDOWN_LINK_RE =
  /!?\[[^\]\n]*\]\(\s*(<[^>\n]*>|[^\s)]+)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g
const MARKDOWN_IMAGE_RE =
  /!\[[^\]\n]*\]\(\s*(<[^>\n]*>|[^\s)]+)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g
const HTML_HREF_RE = /href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi
const EXPLICIT_ANCHOR_RE =
  /<a\b[^>]*\b(?:id|name)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>/gi
const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/
const FENCE_CLOSE_RE = /^ {0,3}(`{3,}|~{3,})\s*$/
const HEADING_RE = /^ {0,3}(#{1,6})(?:[ \t]+(.*))?$/
const HAN_RE = /\p{Script=Han}/u

function pairLabel(pair: DocPair): string {
  return `${pair.name} 文档对（${pair.en} / ${pair.zh}）`
}

function absolutePath(path: string): string {
  return resolve(ROOT, path)
}

function readRequired(path: string): string {
  const absolute = absolutePath(path)
  expect(existsSync(absolute), `缺少必需文档：${path}`).toBe(true)
  const source = readFileSync(absolute, 'utf8')
  expect(source.trim().length, `文档为空：${path}`).toBeGreaterThan(0)
  return source
}

function lineCount(source: string): number {
  const normalized = source.replace(/\r\n?/g, '\n')
  const withoutTrailingNewline = normalized.endsWith('\n')
    ? normalized.slice(0, -1)
    : normalized
  return withoutTrailingNewline.split('\n').length
}

function lineNumberAt(source: string, index: number): number {
  return source.slice(0, index).split('\n').length
}

function maskInlineCode(value: string): string {
  return value.replace(/(`+)([\s\S]*?)\1/g, (match) =>
    match.replace(/[^\n]/g, ' '),
  )
}

function scanMarkdown(source: string): MarkdownScan {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const headings: Heading[] = []
  const codeBlocks: CodeBlock[] = []
  const proseLines: ProseLine[] = []
  const explicitAnchors: string[] = []
  let openFence:
    | {
        character: string
        length: number
        language: string
        startLine: number
        content: string[]
      }
    | undefined

  for (const [index, line] of lines.entries()) {
    const lineNumber = index + 1

    if (openFence) {
      const closeMatch = FENCE_CLOSE_RE.exec(line)
      if (
        closeMatch &&
        closeMatch[1][0] === openFence.character &&
        closeMatch[1].length >= openFence.length
      ) {
        codeBlocks.push({
          language: openFence.language,
          content: openFence.content.join('\n'),
          startLine: openFence.startLine,
        })
        openFence = undefined
      } else {
        openFence.content.push(line)
      }
      continue
    }

    const openMatch = FENCE_OPEN_RE.exec(line)
    if (openMatch) {
      openFence = {
        character: openMatch[1][0],
        length: openMatch[1].length,
        language: openMatch[2].trim().split(/\s+/)[0] ?? '',
        startLine: lineNumber,
        content: [],
      }
      continue
    }

    proseLines.push({ text: line, line: lineNumber })
    const headingMatch = HEADING_RE.exec(line)
    if (headingMatch) {
      headings.push({
        level: headingMatch[1].length,
        text: (headingMatch[2] ?? '')
          .replace(/[ \t]+#+[ \t]*$/, '')
          .trim(),
        line: lineNumber,
      })
    }

    const anchorSource = maskInlineCode(line)
    for (const match of anchorSource.matchAll(EXPLICIT_ANCHOR_RE)) {
      const anchor = match[1] ?? match[2] ?? match[3] ?? ''
      if (anchor) explicitAnchors.push(anchor)
    }
  }

  if (openFence) {
    codeBlocks.push({
      language: openFence.language,
      content: openFence.content.join('\n'),
      startLine: openFence.startLine,
    })
  }

  return { headings, codeBlocks, proseLines, explicitAnchors }
}

function parseDestination(rawTarget: string): {
  target: string
  path: string
  fragment: string
} {
  const target = rawTarget.trim().replace(/^<(.*)>$/, '$1')
  const hashIndex = target.indexOf('#')
  const fragment = hashIndex >= 0 ? target.slice(hashIndex + 1) : ''
  const withoutFragment = hashIndex >= 0 ? target.slice(0, hashIndex) : target
  const queryIndex = withoutFragment.indexOf('?')
  const path = queryIndex >= 0
    ? withoutFragment.slice(0, queryIndex)
    : withoutFragment

  return {
    target,
    path: decodeUrlPart(path),
    fragment: decodeUrlPart(fragment),
  }
}

function decodeUrlPart(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function isExternalTarget(target: string): boolean {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(target)
}

function extractLinks(scan: MarkdownScan): DocumentLink[] {
  const links: DocumentLink[] = []

  for (const { text, line } of scan.proseLines) {
    const searchable = maskInlineCode(text)
    for (const match of searchable.matchAll(MARKDOWN_LINK_RE)) {
      const destination = parseDestination(match[1])
      links.push({ ...destination, line })
    }
    for (const match of searchable.matchAll(HTML_HREF_RE)) {
      const rawTarget = match[1] ?? match[2] ?? match[3] ?? ''
      if (!rawTarget) continue
      const destination = parseDestination(rawTarget)
      links.push({ ...destination, line })
    }
  }

  return links
}

function extractImagePaths(source: string): string[] {
  const paths: string[] = []
  for (const { text } of scanMarkdown(source).proseLines) {
    const searchable = maskInlineCode(text)
    for (const match of searchable.matchAll(MARKDOWN_IMAGE_RE)) {
      paths.push(parseDestination(match[1]).path)
    }
  }
  return paths
}

function resolveLinkedFile(
  documentPath: string,
  linkedPath: string,
): string {
  return resolve(dirname(absolutePath(documentPath)), linkedPath)
}

function headingSlug(heading: string): string {
  const plainText = heading
    .replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/[*_~]/g, '')
    .trim()

  return plainText
    .toLocaleLowerCase('en-US')
    .replace(/[^\p{Letter}\p{Number}\s_-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
}

function documentAnchors(source: string): Set<string> {
  const scan = scanMarkdown(source)
  const anchors = new Set(scan.explicitAnchors)
  const duplicateCounts = new Map<string, number>()

  for (const heading of scan.headings) {
    const base = headingSlug(heading.text)
    if (!base) continue
    const count = duplicateCounts.get(base) ?? 0
    anchors.add(count === 0 ? base : `${base}-${count}`)
    duplicateCounts.set(base, count + 1)
  }

  return anchors
}

function stripBashComment(line: string): string {
  let quote: '"' | "'" | undefined
  let escaped = false

  for (const [index, character] of [...line].entries()) {
    if (escaped) {
      escaped = false
      continue
    }
    if (character === '\\' && quote !== "'") {
      escaped = true
      continue
    }
    if (character === "'" && quote !== '"') {
      quote = quote === "'" ? undefined : "'"
      continue
    }
    if (character === '"' && quote !== "'") {
      quote = quote === '"' ? undefined : '"'
      continue
    }
    if (
      character === '#' &&
      !quote &&
      (index === 0 || /\s/.test(line[index - 1]))
    ) {
      return line.slice(0, index)
    }
  }

  return line
}

function normalizedBashCommands(content: string): string[] {
  return content
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => stripBashComment(line).trim())
    .filter(Boolean)
}

function extractHttpUrls(source: string): string[] {
  const urls = new Set<string>()
  for (const match of source.matchAll(
    /https?:\/\/[^\s<>"'`[\]()（）]+/gi,
  )) {
    const url = match[0].replace(/[.,;:!?，。；：！？、）)\]}]+$/u, '')
    if (url) urls.add(url)
  }
  return [...urls].sort()
}

function extractStableTokens(source: string): string[] {
  const tokens = new Set<string>()
  const patterns: Array<[string, RegExp]> = [
    [
      'env',
      /\b(?:VITE|TURNSTILE|CLOUDFLARE|CHROME|GITHUB)_[A-Z][A-Z0-9_]*\b/g,
    ],
    [
      'storage',
      /\bflyleaf(?:\.v1\.[a-z0-9-]+|-(?:documents\/documents|media\/files|wallpaper-cache\/videos))\b/g,
    ],
    [
      'path',
      /(?<![\w.])\/(?:api(?:\/[A-Za-z0-9_<>:.-]+)*|u\/<slug>(?:\/tools)?|tools)(?![\w.])/g,
    ],
  ]

  for (const [kind, pattern] of patterns) {
    for (const match of source.matchAll(pattern)) {
      tokens.add(`${kind}:${match[0]}`)
    }
  }

  return [...tokens].sort()
}

function readPngDimensions(path: string): { width: number; height: number } {
  const absolute = absolutePath(path)
  const buffer = readFileSync(absolute)
  expect(
    buffer.subarray(0, 8).toString('hex'),
    `${path} 不是合法 PNG`,
  ).toBe('89504e470d0a1a0a')
  expect(
    buffer.toString('ascii', 12, 16),
    `${path} 缺少 PNG IHDR`,
  ).toBe('IHDR')
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  }
}

function expectLanguageSwitcher(
  pair: DocPair,
  path: string,
  source: string,
): void {
  const expected =
    `[English](./${basename(pair.en)}) | ` +
    `[简体中文](./${basename(pair.zh)})`
  const documentTop = source
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .slice(0, 8)
    .join('\n')

  expect(
    documentTop,
    `${pairLabel(pair)}：${path} 顶部缺少固定语言切换链接 ${expected}`,
  ).toContain(expected)
}

function readPackageScripts(): Record<string, string> {
  const manifestPath = 'package.json'
  const source = readRequired(manifestPath)
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch (error) {
    throw new Error(`${manifestPath} 不是合法 JSON：${String(error)}`)
  }

  expect(
    typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed),
    `${manifestPath} 必须包含对象形式的 scripts`,
  ).toBe(true)
  const scripts = (parsed as PackageManifest).scripts
  expect(
    typeof scripts === 'object' && scripts !== null,
    `${manifestPath} 缺少 scripts 对象`,
  ).toBe(true)
  return scripts ?? {}
}

function chineseContentViolations(source: string): string[] {
  const masked = source
    .replace(/<!--[\s\S]*?-->/g, (match) =>
      match.replace(/[^\n]/g, ' '),
    )
    .replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, (match) =>
      match.replace(/[^\n]/g, ' '),
    )
    .replace(/扉页/g, '')
    .replace(/简体中文/g, '')

  return masked
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .flatMap((line, index) =>
      HAN_RE.test(line)
        ? [`README.md:${index + 1}: ${line.trim()}`]
        : [],
    )
}

describe('双语 README 与文档契约', () => {
  for (const pair of DOC_PAIRS) {
    describe(`${pair.name}（${pair.en} / ${pair.zh}）`, () => {
      it('文件存在、非空、行数合规且顶部语言切换互链完整', () => {
        const english = readRequired(pair.en)
        const chinese = readRequired(pair.zh)

        expectLanguageSwitcher(pair, pair.en, english)
        expectLanguageSwitcher(pair, pair.zh, chinese)

        if (pair.maxLines !== undefined) {
          expect(
            lineCount(english),
            `${pair.en} 超过 ${pair.maxLines} 行上限`,
          ).toBeLessThanOrEqual(pair.maxLines)
          expect(
            lineCount(chinese),
            `${pair.zh} 超过 ${pair.maxLines} 行上限`,
          ).toBeLessThanOrEqual(pair.maxLines)
        }
      })

      it('标题层级序列、代码块数量与语言完全一致', () => {
        const englishScan = scanMarkdown(readRequired(pair.en))
        const chineseScan = scanMarkdown(readRequired(pair.zh))
        const englishHeadingLevels = englishScan.headings.map(
          (heading) => heading.level,
        )
        const chineseHeadingLevels = chineseScan.headings.map(
          (heading) => heading.level,
        )
        const englishLanguages = englishScan.codeBlocks.map(
          (block) => block.language,
        )
        const chineseLanguages = chineseScan.codeBlocks.map(
          (block) => block.language,
        )

        expect(
          englishHeadingLevels,
          `${pairLabel(pair)}：标题层级序列不一致`,
        ).toEqual(chineseHeadingLevels)
        expect(
          englishLanguages,
          `${pairLabel(pair)}：代码块数量或语言不一致`,
        ).toEqual(chineseLanguages)
      })

      it('bash 代码块去除注释和空行后命令一致', () => {
        const englishBash = scanMarkdown(readRequired(pair.en)).codeBlocks
          .filter((block) => block.language === 'bash')
          .map((block) => normalizedBashCommands(block.content))
        const chineseBash = scanMarkdown(readRequired(pair.zh)).codeBlocks
          .filter((block) => block.language === 'bash')
          .map((block) => normalizedBashCommands(block.content))

        expect(
          englishBash,
          `${pairLabel(pair)}：bash 命令内容不一致`,
        ).toEqual(chineseBash)
      })

      it('Markdown 相对文件链接均指向存在的文件', () => {
        const failures: string[] = []

        for (const documentPath of [pair.en, pair.zh]) {
          const links = extractLinks(scanMarkdown(readRequired(documentPath)))
          for (const link of links) {
            if (
              !link.path ||
              link.path.startsWith('/') ||
              isExternalTarget(link.path)
            ) {
              continue
            }

            const target = resolveLinkedFile(documentPath, link.path)
            if (!existsSync(target)) {
              failures.push(
                `${documentPath}:${link.line}: 目标不存在 ${link.target}`,
              )
              continue
            }
            if (!statSync(target).isFile()) {
              failures.push(
                `${documentPath}:${link.line}: 目标不是文件 ${link.target}`,
              )
            }
          }
        }

        expect(
          failures,
          `${pairLabel(pair)}：存在无法解析的相对文件链接`,
        ).toEqual([])
      })

      it('页内锚点可解析到标题 slug 或显式锚点', () => {
        const failures: string[] = []
        const anchorsByFile = new Map<string, Set<string>>()

        for (const documentPath of [pair.en, pair.zh]) {
          const links = extractLinks(scanMarkdown(readRequired(documentPath)))
          for (const link of links) {
            if (
              !link.fragment ||
              link.path.startsWith('/') ||
              isExternalTarget(link.path)
            ) {
              continue
            }

            const targetPath = link.path
              ? resolveLinkedFile(documentPath, link.path)
              : absolutePath(documentPath)
            if (!existsSync(targetPath)) {
              failures.push(
                `${documentPath}:${link.line}: 锚点目标文件不存在 ` +
                  `${link.target}`,
              )
              continue
            }
            if (extname(targetPath).toLowerCase() !== '.md') continue

            const targetKey = relative(ROOT, targetPath)
            let anchors = anchorsByFile.get(targetKey)
            if (!anchors) {
              anchors = documentAnchors(readFileSync(targetPath, 'utf8'))
              anchorsByFile.set(targetKey, anchors)
            }
            if (!anchors.has(link.fragment)) {
              failures.push(
                `${documentPath}:${link.line}: ${link.target} 中的 ` +
                  `#${link.fragment} 找不到标题 slug 或显式锚点`,
              )
            }
          }
        }

        expect(
          failures,
          `${pairLabel(pair)}：存在无法解析的页内锚点`,
        ).toEqual([])
      })

      it('HTTP(S) URL 集合一致', () => {
        const englishUrls = extractHttpUrls(readRequired(pair.en))
        const chineseUrls = extractHttpUrls(readRequired(pair.zh))
        const chineseSet = new Set(chineseUrls)
        const englishSet = new Set(englishUrls)

        expect(
          {
            onlyEnglish: englishUrls.filter((url) => !chineseSet.has(url)),
            onlyChinese: chineseUrls.filter((url) => !englishSet.has(url)),
          },
          `${pairLabel(pair)}：HTTP(S) URL 集合不一致`,
        ).toEqual({ onlyEnglish: [], onlyChinese: [] })
      })

      it('环境变量、storage key 与 API/公开主页路径集合一致', () => {
        const englishTokens = extractStableTokens(readRequired(pair.en))
        const chineseTokens = extractStableTokens(readRequired(pair.zh))
        const chineseSet = new Set(chineseTokens)
        const englishSet = new Set(englishTokens)

        expect(
          {
            onlyEnglish: englishTokens.filter(
              (token) => !chineseSet.has(token),
            ),
            onlyChinese: chineseTokens.filter(
              (token) => !englishSet.has(token),
            ),
          },
          `${pairLabel(pair)}：稳定标识集合不一致`,
        ).toEqual({ onlyEnglish: [], onlyChinese: [] })
      })
    })
  }

  it('README 按语言链接 canonical 文档或对应中文文档', () => {
    const englishLinks = new Set(
      extractLinks(scanMarkdown(readRequired('README.md')))
        .filter(
          (link) =>
            !isExternalTarget(link.target) &&
            !link.path.startsWith('/'),
        )
        .map((link) => link.path.replace(/^\.\//, '')),
    )
    const chineseLinks = new Set(
      extractLinks(scanMarkdown(readRequired('README.zh-CN.md')))
        .filter(
          (link) =>
            !isExternalTarget(link.target) &&
            !link.path.startsWith('/'),
        )
        .map((link) => link.path.replace(/^\.\//, '')),
    )
    const localizedTargets = README_DOC_TARGETS.map((path) =>
      path.replace(/\.md$/, '.zh-CN.md'),
    )

    expect(
      README_DOC_TARGETS.filter((path) => !englishLinks.has(path)),
      'README.md 缺少 canonical 英文文档链接',
    ).toEqual([])
    expect(
      localizedTargets.filter((path) => !chineseLinks.has(path)),
      'README.zh-CN.md 缺少对应的 .zh-CN.md 文档链接',
    ).toEqual([])
    expect(
      localizedTargets.filter((path) => englishLinks.has(path)),
      'README.md 不应链接中文版手册',
    ).toEqual([])
    expect(
      README_DOC_TARGETS.filter((path) => chineseLinks.has(path)),
      'README.zh-CN.md 不应在手册入口中使用英文 canonical 链接',
    ).toEqual([])
  })

  it('所有 npm run script 均存在于 package.json，发布脚本文件存在', () => {
    const scripts = readPackageScripts()
    const failures: string[] = []
    let usesPussCommand = false

    for (const pair of DOC_PAIRS) {
      for (const path of [pair.en, pair.zh]) {
        const source = readRequired(path)
        for (const match of source.matchAll(
          /\bnpm\s+run\s+([A-Za-z0-9:_-]+)/g,
        )) {
          const script = match[1]
          if (!Object.prototype.hasOwnProperty.call(scripts, script)) {
            failures.push(
              `${path}:${lineNumberAt(source, match.index ?? 0)}: ` +
                `package.json 缺少 script "${script}"`,
            )
          }
        }
        if (source.includes('./puss.command')) usesPussCommand = true
      }
    }

    expect(
      failures,
      '文档引用了 package.json 中不存在的 npm script',
    ).toEqual([])
    if (usesPussCommand) {
      expect(
        existsSync(absolutePath('puss.command')),
        '文档引用了 ./puss.command，但仓库根目录缺少该文件',
      ).toBe(true)
    }
  })

  it('英文 README 包含旧中文 README 的隐藏兼容锚点', () => {
    const anchors = new Set(
      scanMarkdown(readRequired('README.md')).explicitAnchors,
    )
    const missing = README_COMPATIBILITY_ANCHORS.filter(
      (anchor) => !anchors.has(anchor),
    )

    expect(
      missing,
      'README.md 缺少旧中文 README 的隐藏兼容锚点',
    ).toEqual([])
  })

  it('README 运行截图与文档语言一一对应且尺寸一致', () => {
    for (const [documentPath, expectedPaths] of Object.entries(
      README_SCREENSHOTS,
    )) {
      const screenshotPaths = extractImagePaths(
        readRequired(documentPath),
      ).filter((path) => path.startsWith('docs/assets/readme/'))

      expect(
        [...screenshotPaths].sort(),
        `${documentPath} 的运行截图清单不正确`,
      ).toEqual([...expectedPaths].sort())

      for (const path of expectedPaths) {
        const dimensions = readPngDimensions(path)
        expect(dimensions, `${path} 截图尺寸应为 1440x900`).toEqual({
          width: 1440,
          height: 900,
        })
      }
    }

    expect(
      extractImagePaths(readRequired('README.md')).filter((path) =>
        path.includes('.zh-CN'),
      ),
      'README.md 不应引用中文版截图',
    ).toEqual([])
    expect(
      extractImagePaths(readRequired('README.zh-CN.md')).filter((path) =>
        path.includes('-en-US'),
      ),
      'README.zh-CN.md 不应引用英文版截图',
    ).toEqual([])
  })

  it('英文 README 无残留中文正文，中文 README 含中文标题', () => {
    const english = readRequired('README.md')
    const chinese = readRequired('README.zh-CN.md')
    const firstChineseHeading = scanMarkdown(chinese).headings[0]

    expect(
      chineseContentViolations(english),
      'README.md 除“扉页”“简体中文”与兼容锚点外仍含中文正文',
    ).toEqual([])
    expect(
      firstChineseHeading?.level,
      'README.zh-CN.md 必须以一级标题开头',
    ).toBe(1)
    expect(
      firstChineseHeading?.text,
      'README.zh-CN.md 一级标题必须包含中文',
    ).toMatch(HAN_RE)
  })
})
