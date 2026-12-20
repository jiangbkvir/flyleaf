# 部署指南

[English](./deployment.md) | [简体中文](./deployment.zh-CN.md)

扉页以 Cloudflare Worker、静态资源、D1 与 R2 运行。同一次发布还会生成 GitHub Pages 静态站与 Chrome/Edge 扩展。生产部署由统一的 GitHub Actions Release 流程负责；直接使用 Wrangler 部署仅供排查问题。

本地 Vite/Worker 启动、本地 D1 迁移、测试与构建命令见[开发指南](./development.zh-CN.md)。本文聚焦生产资源、发布自动化和外部平台发布。

## 生产地址

下表是本仓库的参考部署地址。Fork 后必须替换为自己的域名、仓库和商店条目。

| 目标 | 参考地址 | 发布来源 |
| --- | --- | --- |
| Cloudflare 自定义域名 | `https://nav.diaomao.icu/` | `发布 Cloudflare` Job |
| Cloudflare Workers 默认域名 | `https://flyleaf.jiangbkvir.workers.dev/` | `发布 Cloudflare` Job |
| GitHub Pages | `https://jiangbkvir.github.io/flyleaf/` | `发布 GitHub Pages` Job |
| Chrome 应用商店 | `https://chromewebstore.google.com/detail/kogojngabjhbfjiabciocdlbgimplaab` | `发布 Chrome 应用商店` Job |
| GitHub Releases | `https://github.com/jiangbkvir/flyleaf/releases/latest` | `发布 GitHub Release` Job |

## 部署前准备

- 拥有可创建 Workers、D1 数据库与 R2 桶权限的 Cloudflare 账户。
- 拥有配置 Actions Secrets 与 GitHub Pages 权限的 GitHub 仓库。
- 仅在需要自动发布到商店时，准备 Chrome Web Store 开发者账户。
- 已安装本仓库的 Node.js 依赖，并在提交前完成本地验证。
- 已阅读 [AI Coding 规范](../AI_CODING.md)、[开发质量门禁](./quality-gates.md)与 [GitHub 主分支保护](./github-main-protection.md)中的发布规则。

GitHub Actions 使用 Node.js 22。统一 Release 只从 `main` 部署，不会从 `dev` 或只读检查的 `Frontend CI` 工作流部署。

## Cloudflare 首次配置

`wrangler.jsonc` 中的资源名与绑定属于部署契约：

| 资源 | 配置 |
| --- | --- |
| Worker | `flyleaf` |
| 静态资源 | `./dist`，绑定 `ASSETS` |
| D1 绑定 | `DB` |
| D1 数据库 | `flyleaf`，迁移目录 `migrations` |
| R2 绑定 | `MEDIA` |
| R2 桶 | `flyleaf-media` |

`wrangler.jsonc` 当前包含本仓库生产环境的 D1 `database_id`。Fork 后必须替换为自己执行 `d1 create` 后返回的 ID。

### 登录 Cloudflare

```bash
npx wrangler login
```

### 创建 D1 数据库

```bash
npx wrangler d1 create flyleaf
```

把命令返回的 `database_id` 填入 `wrangler.jsonc` 的 `d1_databases` 配置。绑定名、数据库名与迁移目录必须继续与 `package.json` 的数据库脚本和 `.github/workflows/release.yml` 的 Cloudflare 部署步骤保持一致。

### 创建 R2 桶

```bash
npx wrangler r2 bucket create flyleaf-media
```

R2 桶保存用户上传的媒体与动态壁纸资源。统一 Release 在部署 Worker 前会执行 `scripts/sync-wallpapers.mjs --remote --prune-dist` 同步壁纸媒体。

### 执行数据库迁移

```bash
npm run db:migrate:remote
```

该命令实际执行 `wrangler d1 migrations apply flyleaf --remote`。`migrations/` 下的文件必须按顺序全部应用。统一 Release 每次部署 Cloudflare 前都会再次执行远端迁移，因此首次配置只需建立数据库并应用当前 schema。

## 部署 Worker

正式生产部署只能由仓库所有者从干净的 `dev` 分支执行：

```bash
./puss.command
```

脚本会检查工作树，对可部署改动升级 `package.json` 与 `package-lock.json` 版本，执行完整验证，以 `--no-ff` 合并 `dev → main`，把 `dev` 指向发布合并提交，创建 `vX.Y.Z` 注释 Tag，并原子推送 `main`、`dev` 与 Tag。版本严格提升后才会触发统一 Release。纯文档改动可以选择 `skip`，此时只原子推送 `main` 与 `dev`，不创建 Tag，也不会触发发布。

仅在本机排查部署问题时，才可以构建并部署当前工作区：

```bash
npm run deploy
```

该命令执行生产构建与 `wrangler deploy`，不会创建版本、Tag、GitHub Release、GitHub Pages 部署或 Chrome Web Store 提审。不得用它替代正式发布流程。

## GitHub Actions 统一发布

工作流为 `.github/workflows/release.yml`，名称为 `Release · 检查、打包与发布`。它在推送 `main` 且 `package.json` 发生变化时启动，并仅在版本严格高于推送前版本时继续。纯文档合并没有修改 `package.json`，不会触发；修改 `package.json` 但未提升版本时，`版本检查` Job 会跳过发布。

发布契约如下：

| 阶段 | Job 名称 | 结果 |
| --- | --- | --- |
| 版本检查 | `版本检查` | 确认版本严格提升并计算 `vX.Y.Z`。 |
| 代码检查 | `代码检查` | 执行完整项目验证。 |
| Tag 门禁 | `创建或校验发布 Tag` | 在任何打包或部署前确保 Tag 指向当前 `main` 提交。 |
| 打包 | `打包 Cloudflare 网页`、`打包 GitHub Pages`、`打包浏览器扩展` | 分别构建三个平台的产物。 |
| 发布门禁 | `发布门禁` | 确认全部打包成功，且 `main` 仍使用本次发布版本。 |
| 发布 | `发布 Cloudflare`、`发布 GitHub Pages`、`发布 GitHub Release`、`发布 Chrome 应用商店` | 在同一次 Release 中分别发布各目标。 |

工作流使用 `flyleaf-main-release` 并发组并设置 `cancel-in-progress: false`，因此发布任务串行执行。Tag 缺失或指向其他提交时失败关闭；只有指向同一提交的既有 Tag 才会复用，且不得覆盖。

`发布 Cloudflare` Job 在 `npx wrangler deploy` 前依次执行远端 D1 迁移、R2 壁纸同步、可选的 Worker 扩展 ID 同步和可选的 Turnstile Secret 同步。它使用 `CLOUDFLARE_API_TOKEN` 与 `CLOUDFLARE_ACCOUNT_ID`；该 Token 不会传给代码检查或打包 Job。

## Actions Secrets

在 `Settings → Secrets and variables → Actions` 配置仓库 Secrets。

| Secret | 要求 | 使用方 | 说明 |
| --- | --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare 部署必需 | `发布 Cloudflare` | 需要 Workers Scripts、D1 与 R2 编辑权限；只有使用自定义域或路由时才需要 Workers Routes 编辑权限。 |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 部署必需 | `发布 Cloudflare` | Cloudflare Account ID。 |
| `CHROME_WEB_STORE_EXTENSION_ID` | 可选；扩展授权和商店发布必需 | `发布 Cloudflare`、`发布 Chrome 应用商店` | 商店扩展 ID；同时会同步为 Worker 的 `CHROME_EXTENSION_ID`。 |
| `CHROME_WEB_STORE_PUBLISHER_ID` | 商店五件套之一，需一起配置 | `发布 Chrome 应用商店` | Chrome Web Store 发布者 ID。 |
| `CHROME_WEB_STORE_CLIENT_ID` | 商店五件套之一，需一起配置 | `发布 Chrome 应用商店` | Google OAuth 客户端 ID。 |
| `CHROME_WEB_STORE_CLIENT_SECRET` | 商店五件套之一，需一起配置 | `发布 Chrome 应用商店` | Google OAuth 客户端 Secret。 |
| `CHROME_WEB_STORE_REFRESH_TOKEN` | 商店五件套之一，需一起配置 | `发布 Chrome 应用商店` | 具有 `https://www.googleapis.com/auth/chromewebstore` 范围的 refresh token。 |
| `VITE_TURNSTILE_SITE_KEY` | 可选 | `打包 Cloudflare 网页` | 构建时写入前端的公开 Turnstile Site Key。 |
| `TURNSTILE_SECRET` | 可选 | `发布 Cloudflare` | 服务端 Turnstile Secret，会同步到 Worker。 |

五个 `CHROME_WEB_STORE_*` Secret 必须一起配置，商店上传与提审才会执行。Tag 和 GitHub Release 操作使用内置的 `GITHUB_TOKEN`，它不是需要手工创建的仓库 Secret。

在 `My Profile → API Tokens → Create Token` 创建 Cloudflare API Token。推荐从 `Edit Cloudflare Workers` 模板开始，并为当前账户显式添加 `D1: 编辑` 与 R2 编辑权限。只有配置自定义域或路由时才添加 `Workers Routes: 编辑`。建议设置有效期并定期轮换 Token。

## GitHub Pages

`打包 GitHub Pages` Job 使用 `VITE_STATIC_MODE=true` 和 `VITE_BASE_PATH=/${{ github.event.repository.name }}/` 构建同一套界面。它把 `dist/index.html` 复制为 `dist/404.html`，创建 `dist/.nojekyll`，上传 Pages 产物，再由 `发布 GitHub Pages` 使用 `actions/deploy-pages@v5` 发布。

在 `Settings → Pages` 中启用 Pages，并把 Source 设置为 `GitHub Actions`。静态版没有 Worker、账户登录、云端同步或公开主页，设置与浏览器数据只保存在本地。本仓库的参考地址为 `https://jiangbkvir.github.io/flyleaf/`；Fork 会通过工作流表达式自动使用自己的仓库名，只需改用对应的 Pages 地址。

## Turnstile（可选）

不配置 Turnstile 也能注册和登录；启用后前端会显示验证组件，Worker 会校验响应 Token。

| 变量 | 运行位置 | 用途 |
| --- | --- | --- |
| `VITE_TURNSTILE_SITE_KEY` | Vite 构建 | 写入前端的公开 Site Key；修改后必须重新构建并发布。 |
| `TURNSTILE_SECRET` | Cloudflare Worker | 服务端校验 Secret；统一 Release 会在部署前写入 Worker。 |

本地开发时，在 `.env.local` 写入 `VITE_TURNSTILE_SITE_KEY`，在 `.dev.vars` 写入 `TURNSTILE_SECRET`。启动命令及 `.env.example`、`.dev.vars.example` 示例见[开发指南](./development.zh-CN.md)。不得提交 `.env.local`、`.dev.vars` 或生产凭据。

## Chrome 扩展发布

扩展打包与发布属于同一次统一 Release。`打包浏览器扩展` Job 会校验 `dist-extension/manifest.json` 与 `package.json` 版本一致，拒绝打包动态壁纸视频，并生成根目录包含 `manifest.json` 的 `flyleaf-extension-vX.Y.Z.zip`。

- `发布 GitHub Release` 始终发布扩展 ZIP，供 Chrome/Edge 手动安装。
- `发布 Chrome 应用商店` 只有在五个 Chrome Web Store Secret 全部存在时，才上传并提交同一个 ZIP；上传前若发现旧提交仍在审核，会先撤销旧审核并等待状态退出 `PENDING_REVIEW`，再提交本次最新包。
- 商店凭据不完整时，仅商店 Job 跳过；Cloudflare、GitHub Pages 与 GitHub Release 继续发布。
- 商店 API 失败、旧审核撤销失败或审核拒绝会使 Release run 失败，但不会回滚已经完成的平台部署。撤销失败时不会继续上传，避免旧审核与最新包状态不一致。审核与最终上架时间由 Google 决定。
- 配置 `CHROME_WEB_STORE_EXTENSION_ID` 后，Cloudflare Job 会把它同步为 Worker 的 `CHROME_EXTENSION_ID`；未配置时扩展授权不可用，但普通网站登录仍可正常使用。

Chrome Web Store 的详细配置与 API 契约见 [Chrome 扩展自动发布](./chrome-extension-release.md)，发布门禁见[开发质量门禁](./quality-gates.md)，服务端分支保护见 [GitHub 主分支保护](./github-main-protection.md)。这些深度文档目前均为简体中文。

## 应用限制

以下限制由 Worker 强制执行，不是 Cloudflare 套餐配额。

| 限制 | 当前值 |
| --- | --- |
| 每个账户媒体空间 | 500MB |
| 单张图片上传 | 10MB |
| 单个视频上传 | 30MB |
| 公开主页 JSON | 2MB |

## 相关文档

- [开发指南](./development.zh-CN.md)
- [开发质量门禁](./quality-gates.md)
- [Chrome 扩展自动发布](./chrome-extension-release.md)
- [GitHub 主分支保护](./github-main-protection.md)
- [AI Coding 规范](../AI_CODING.md)
