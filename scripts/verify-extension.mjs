import { access, readFile, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPackageVersion } from './release.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const output = path.join(root, 'dist-extension')
const manifest = JSON.parse(await readFile(path.join(output, 'manifest.json'), 'utf8'))
const expectedVersion = readPackageVersion(root)

function assert(condition, message) {
  if (!condition) throw new Error(`扩展构建校验失败：${message}`)
}

assert(manifest.manifest_version === 3, 'manifest_version 必须为 3')
assert(manifest.version === expectedVersion, `manifest 版本必须为 ${expectedVersion}`)
assert(manifest.default_locale === 'en', 'default_locale 必须为 en')
assert(manifest.chrome_url_overrides?.newtab === 'index.html', '必须接管新标签页')
assert(
  manifest.background?.service_worker === 'background.js' &&
    manifest.background?.type === 'module',
  '后台脚本必须配置为模块化 service worker',
)
assert(
  manifest.content_security_policy?.extension_pages?.includes("script-src 'self'"),
  '必须禁止扩展页面执行远程脚本',
)
assert(manifest.permissions?.includes('identity'), '缺少 identity 权限')
assert(manifest.permissions?.includes('storage'), '缺少 storage 权限')
assert(
  manifest.optional_permissions?.includes('bookmarks'),
  '必须声明可选的 bookmarks 权限',
)
assert(
  !manifest.permissions?.includes('bookmarks'),
  'bookmarks 不能作为必选权限',
)
assert(!manifest.permissions?.includes('history'), '不应申请浏览历史权限')
assert(!manifest.permissions?.includes('tabs'), '不应申请标签页读取权限')

for (const size of [16, 32, 48, 128]) {
  const icon = manifest.icons?.[String(size)]
  assert(typeof icon === 'string' && icon.length > 0, `缺少 ${size}px 图标配置`)
  await access(path.join(output, icon))
}
for (const script of ['background.js', 'extension-update.js']) {
  await access(path.join(output, script))
}

const html = await readFile(path.join(output, 'index.html'), 'utf8')
assert(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), 'HTML 中不能包含内联脚本')
assert(!/<script[^>]+src=["']https?:\/\//i.test(html), 'HTML 中不能加载远程脚本')
assert(html.includes('/theme-init.js'), '缺少主题初始化脚本')
assert(html.includes('/locale-init.js'), '缺少语言初始化脚本')
await access(path.join(output, 'locale-init.js'))

const expectedLocales = ['en', 'zh_CN', 'zh_TW', 'ja']
const localeMessages = new Map()
for (const locale of expectedLocales) {
  const file = path.join(output, '_locales', locale, 'messages.json')
  await access(file)
  const messages = JSON.parse(await readFile(file, 'utf8'))
  localeMessages.set(locale, messages)
}

const messageReferences = [
  ...JSON.stringify(manifest).matchAll(/__MSG_([A-Za-z0-9_]+)__/g),
].map((match) => match[1])
assert(messageReferences.length > 0, '清单必须使用本地化名称与描述')

function placeholders(message) {
  return [...String(message).matchAll(/\$([A-Za-z0-9_]+)\$/g)]
    .map((match) => match[1])
    .sort()
}

for (const [locale, messages] of localeMessages) {
  for (const key of messageReferences) {
    assert(
      typeof messages[key]?.message === 'string' && messages[key].message.length > 0,
      `${locale} 语言包缺少 ${key}`,
    )
  }
  for (const key of Object.keys(messages)) {
    const expected = placeholders(localeMessages.get('en')[key]?.message)
    assert(
      JSON.stringify(placeholders(messages[key]?.message)) ===
        JSON.stringify(expected),
      `${locale} 语言包 ${key} 的占位符与 en 不一致`,
    )
  }
}

const videoDirectory = path.join(output, 'wallpapers', 'dynamic', 'video')
try {
  await access(videoDirectory)
  throw new Error('扩展构建校验失败：不应打包动态壁纸视频')
} catch (error) {
  if (error instanceof Error && error.message.startsWith('扩展构建校验失败')) throw error
}

async function filesIn(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const target = path.join(directory, entry.name)
      return entry.isDirectory() ? filesIn(target) : [target]
    }),
  )
  return nested.flat()
}

const files = await filesIn(output)
assert(
  !files.some((file) => /\.(mp4|webm|map)$/i.test(file)),
  '产物不能包含动态壁纸视频或 sourcemap',
)
for (const file of files) {
  const info = await stat(file)
  assert(info.size < 8 * 1024 * 1024, `单个文件超过 8MB：${path.relative(output, file)}`)
}

let totalBytes = 0
for (const file of files) {
  totalBytes += (await stat(file)).size
}

console.log(
  `扩展构建校验通过：${files.length} 个文件，${(totalBytes / (1024 * 1024)).toFixed(2)}MB`,
)
