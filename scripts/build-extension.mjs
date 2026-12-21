import { cp, copyFile, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { readPackageVersion } from './release.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const output = path.join(root, 'dist-extension')
const publicRoot = path.join(root, 'public')

await build({ configFile: path.join(root, 'vite.extension.config.ts') })

await mkdir(output, { recursive: true })
for (const relativePath of [
  'favicon.svg',
  'theme-init.js',
  'locale-init.js',
  'data/bing-wallpapers.json',
  'fonts/yozai',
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
await cp(path.join(root, 'extension', '_locales'), path.join(output, '_locales'), {
  recursive: true,
})

const manifestSource = path.join(root, 'extension', 'manifest.json')
const sourceManifest = JSON.parse(await readFile(manifestSource, 'utf8'))
const manifest = {
  ...sourceManifest,
  manifest_version: sourceManifest.manifest_version,
  name: sourceManifest.name,
  version: readPackageVersion(root),
}
await writeFile(path.join(output, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
for (const script of ['background.js', 'extension-update.js']) {
  await copyFile(
    path.join(root, 'extension', script),
    path.join(output, script),
  )
}
await cp(path.join(root, 'extension', 'icons'), path.join(output, 'icons'), {
  recursive: true,
})

await rm(path.join(output, 'wallpapers', 'dynamic', 'video'), {
  recursive: true,
  force: true,
})
