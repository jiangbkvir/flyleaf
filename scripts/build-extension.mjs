import { cp, copyFile, mkdir, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const output = path.join(root, 'dist-extension')
const publicRoot = path.join(root, 'public')

await build({ configFile: path.join(root, 'vite.extension.config.ts') })

await mkdir(output, { recursive: true })
for (const relativePath of [
  'favicon.svg',
  'theme-init.js',
  'data/bing-wallpapers.json',
  'wallpapers/official',
  'wallpapers/dynamic/poster',
]) {
  const source = path.join(publicRoot, relativePath)
  const destination = path.join(output, relativePath)
  await mkdir(path.dirname(destination), { recursive: true })
  const stats = await stat(source)
  if (stats.isDirectory()) {
    await cp(source, destination, { recursive: true })
  } else {
    await copyFile(source, destination)
  }
}

const manifestSource = path.join(root, 'extension', 'manifest.json')
await copyFile(manifestSource, path.join(output, 'manifest.json'))
await cp(path.join(root, 'extension', 'icons'), path.join(output, 'icons'), {
  recursive: true,
})

await rm(path.join(output, 'wallpapers', 'dynamic', 'video'), {
  recursive: true,
  force: true,
})
