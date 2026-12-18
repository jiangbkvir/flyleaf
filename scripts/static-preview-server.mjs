import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function readOptions(args) {
  const options = { host: '127.0.0.1', port: 4174, dist: path.join(root, 'dist') }
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index]
    if (argument === '--host') options.host = args[++index]
    else if (argument === '--port') options.port = Number(args[++index])
    else if (argument === '--dist') options.dist = path.resolve(args[++index])
    else throw new Error(`未知参数：${argument}`)
  }
  return options
}

function readHeaderRules(file) {
  const rules = []
  let current = null
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/u)) {
    if (!line.trim()) continue
    if (!/^\s/u.test(line)) {
      current = { pattern: line.trim(), headers: {} }
      rules.push(current)
      continue
    }
    const match = /^\s+([^:]+):\s*(.*)$/u.exec(line)
    if (match && current) current.headers[match[1].toLowerCase()] = match[2]
  }
  return rules
}

function matchesPattern(pattern, pathname) {
  if (pattern === '/*') return true
  if (pattern.endsWith('/*')) return pathname.startsWith(pattern.slice(0, -1))
  return pathname === pattern
}

function contentType(file) {
  const extension = path.extname(file).toLowerCase()
  return {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.ico': 'image/x-icon',
    '.jpeg': 'image/jpeg',
    '.jpg': 'image/jpeg',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.mp4': 'video/mp4',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.webm': 'video/webm',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
  }[extension] ?? 'application/octet-stream'
}

function resolveFile(dist, pathname) {
  let decoded
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return null
  }
  const candidate = path.resolve(dist, `.${decoded}`)
  const relative = path.relative(dist, candidate)
  if (relative.startsWith('..') || path.isAbsolute(relative)) return null
  if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  if (path.extname(decoded)) return null
  return path.join(dist, 'index.html')
}

function main() {
  const options = readOptions(process.argv.slice(2))
  const headersFile = path.join(options.dist, '_headers')
  if (!existsSync(path.join(options.dist, 'index.html'))) {
    throw new Error(`找不到 ${path.join(options.dist, 'index.html')}，请先运行 npm run build`)
  }
  const rules = readHeaderRules(headersFile)
  const server = createServer((request, response) => {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname
    const file = resolveFile(options.dist, pathname)
    if (!file) {
      response.writeHead(404).end('Not found')
      return
    }
    const headers = { 'content-type': contentType(file) }
    for (const rule of rules) {
      if (matchesPattern(rule.pattern, pathname)) Object.assign(headers, rule.headers)
    }
    const body = readFileSync(file)
    response.writeHead(200, headers)
    response.end(request.method === 'HEAD' ? undefined : body)
  })
  server.on('error', (error) => {
    const message =
      error && typeof error === 'object' && 'code' in error && error.code === 'EADDRINUSE'
        ? `预览端口 ${options.host}:${options.port} 已被占用，请先停止占用进程或指定其他 --port`
        : error instanceof Error
          ? error.message
          : String(error)
    console.error(message)
    process.exitCode = 1
    server.close()
  })
  server.listen(options.port, options.host, () => {
    console.log(`扉页预览：http://${options.host}:${options.port}`)
  })
}

try {
  main()
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
