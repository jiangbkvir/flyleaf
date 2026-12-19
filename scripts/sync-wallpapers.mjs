import { access, readdir, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  dynamicWallpaperUploadPath,
  mediaBucketNameFromConfig,
} from './wallpaper-media.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourceDirectory = path.join(root, 'public/wallpapers/dynamic/video')
const distDirectory = path.join(root, 'dist/wallpapers/dynamic/video')
const args = new Set(process.argv.slice(2))
const wranglerConfig = JSON.parse(
  await readFile(path.join(root, 'wrangler.jsonc'), 'utf8'),
)
const bucketName = mediaBucketNameFromConfig(wranglerConfig)

if (!args.has('--remote')) {
  throw new Error('上传壁纸需要显式传入 --remote；本脚本不会默认访问 Cloudflare。')
}

await access(sourceDirectory)
const files = (await readdir(sourceDirectory, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && /^[a-z0-9-]+\.mp4$/i.test(entry.name))
  .map((entry) => entry.name)
  .sort()

if (files.length === 0) throw new Error('没有找到动态壁纸 MP4 文件')

function upload(filename) {
  const source = path.join(sourceDirectory, filename)
  const target = dynamicWallpaperUploadPath(bucketName, filename)
  const child = spawn(
    'npx',
    [
      'wrangler',
      'r2',
      'object',
      'put',
      target,
      '--file',
      source,
      '--content-type',
      'video/mp4',
      '--cache-control',
      'public, max-age=2592000, immutable',
      '--remote',
      '--force',
    ],
    { cwd: root, stdio: 'inherit' },
  )
  return new Promise((resolve, reject) => {
    child.once('error', reject)
    child.once('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`上传 ${filename} 失败，wrangler 退出码：${code}`))
    })
  })
}

let nextIndex = 0
const workers = Array.from({ length: Math.min(3, files.length) }, async () => {
  while (nextIndex < files.length) {
    const filename = files[nextIndex]
    nextIndex += 1
    await upload(filename)
  }
})
await Promise.all(workers)

if (args.has('--prune-dist')) {
  await rm(distDirectory, { recursive: true, force: true })
  console.log(`已从 Cloudflare 构建产物移除 ${files.length} 个视频，使用 R2 同源读取。`)
}

console.log(`动态壁纸同步完成：${files.length} 个对象。`)
