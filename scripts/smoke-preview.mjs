import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkSite } from './smoke-check.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function optionValue(args, name, fallback) {
  const index = args.indexOf(name)
  return index < 0 ? fallback : args[index + 1]
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitForPreview(url, server, readOutput) {
  const deadline = Date.now() + 15_000
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(
        `预览服务器提前退出，代码 ${server.exitCode}${readOutput() ? `\n${readOutput()}` : ''}`,
      )
    }
    if (!readOutput().includes('扉页预览：')) {
      await wait(100)
      continue
    }
    try {
      const response = await fetch(url)
      if (response.ok) {
        await wait(150)
        if (server.exitCode !== null) {
          throw new Error(`预览服务器启动后退出，代码 ${server.exitCode}`)
        }
        return
      }
    } catch {
      await wait(250)
    }
  }
  throw new Error(`等待预览服务器超时：${url}`)
}

async function main() {
  const args = process.argv.slice(2)
  const dist = path.resolve(optionValue(args, '--dist', path.join(root, 'dist')))
  const port = Number(optionValue(args, '--port', '4174'))
  const host = optionValue(args, '--host', '127.0.0.1')
  const url = `http://${host}:${port}/`
  let output = ''
  const server = spawn(
    process.execPath,
    [path.join(root, 'scripts/static-preview-server.mjs'), '--dist', dist, '--host', host, '--port', String(port)],
    { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] },
  )
  const capture = (chunk) => {
    const text = chunk.toString()
    output += text
    process.stdout.write(text)
  }
  server.stdout.on('data', capture)
  server.stderr.on('data', capture)

  try {
    await waitForPreview(url, server, () => output)
    const result = await checkSite(url)
    for (const error of result.errors) console.error(`✖ ${error}`)
    if (result.errors.length) process.exitCode = 1
    else console.log(`本地冒烟检查通过：${result.assets.length} 个入口资源可访问，安全响应头完整。`)
  } finally {
    server.kill('SIGTERM')
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
