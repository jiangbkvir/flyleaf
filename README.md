# 扉页 Flyleaf

一个以个人为中心的信息枢纽：大搜索框、每日时间与农历、常用网址、壁纸与主题设置，组成每天打开浏览器的第一页。

## 使用方式

### 在线页面

- **GitHub Pages（纯静态、无需登录）**：https://jiangbkvir.github.io/flyleaf/
- **Cloudflare 自定义域名（含同步与公开主页）**：https://nav.diaomao.icu/
- **Cloudflare Workers 默认域名**：https://flyleaf.jiangbkvir.workers.dev/

GitHub Pages 版把首屏设置、搜索引擎与书签保存在当前浏览器，把备忘录、待办、工具布局与必应缓存保存在 IndexedDB；不提供账号同步和公开主页。Cloudflare 版支持登录同步、公开主页和云端媒体。

### 浏览器扩展（Chrome / Edge Chromium）

扩展会把扉页设为浏览器的新标签页，本地配置与网页版浏览器存储相互独立，登录后仍可通过账户同步。

#### 从 Chrome 应用商店安装

1. 打开 [扉页 Flyleaf Chrome 应用商店页面](https://chromewebstore.google.com/detail/kogojngabjhbfjiabciocdlbgimplaab)。
2. 点击「添加至 Chrome」，确认权限后新开一个标签页即可进入扉页。
3. 商店安装版会由浏览器自动更新；Edge Chromium 可从 Chrome 应用商店安装兼容扩展。

#### 手动加载打包的扩展

适合安装包测试、商店暂不可用或需要离线验证时使用：

1. 打开 [GitHub Releases](https://github.com/jiangbkvir/flyleaf/releases/latest)，下载最新发布包 `flyleaf-extension-v<版本>.zip`；也可以在本地执行 `npm ci && npm run build:extension`，直接使用生成的 `dist-extension/` 目录。
2. 如果下载的是 ZIP，请解压得到包含 `manifest.json` 的目录，并把目录放到固定位置，安装后不要删除或移动。
3. Chrome 打开 `chrome://extensions/`，Edge Chromium 打开 `edge://extensions/`。
4. 开启「开发者模式」，点击「加载已解压的扩展程序」，选择包含 `manifest.json` 的目录。
5. 新开一个标签页确认扉页已接管新标签页。

手动加载版不会自动更新；下载新构建后请在扩展管理页点击「重新加载」。不要同时启用商店版和手动加载版，以免两个扩展争用新标签页。

扉页默认是**纯本地模式**。不注册、不登录也能完整使用搜索、书签、壁纸、主题、导入导出等全部本机功能。登录仅用于两件事：

- 多设备同步设置、搜索引擎、分类与网址。
- 生成一个公开主页，把自己的首页分享给别人。

## 功能

- **搜索起点**：一体化搜索框，支持 `/` 聚焦、Enter 搜索、直接输入网址打开；左侧引擎可只显示图标，也可在设置中显示完整名称。
- **搜索引擎库**：内置 51 个引擎，覆盖搜索、AI、社区、影音、购物、生活、工具、图片 8 个分类；支持启用/隐藏、自定义添加、拖拽排序与恢复默认。
- **时间日期**：时钟、日期、星期与农历；日期支持年月日、`YYYY-MM-DD`、`YYYYMMDD` 等格式；时间卡片可切换为磨砂卡片或无卡片。
- **个人书签**：分类 + 一级分组 + 网址卡片，支持添加、编辑、隐藏、删除与分类切换；首页展示开关可一键切换，并按点击次数自动生成最多 12 个「常用」网址。
- **壁纸库**：官方自制壁纸、必应每日壁纸、31 段动态壁纸、纯色壁纸、本机图片/视频、收藏与参数微调。
- **主题系统**：主题色是系统强调色；纯色壁纸可叠加柔光、极光、暮光、弥散、素纸等模糊光晕，也可调整遮罩、模糊与填充方式。
- **设置抽屉**：桌面端右侧抽屉、移动端底部面板；外观、搜索、网址、通用四个分页。
- **小组件仪表盘**：`/tools` 内置 28 个小组件，按资讯、效率、生活、工具分组添加；每个组件拥有独立配置目录并由框架自动扫描，支持数据版本迁移、共享请求缓存与错误隔离。
- **账户与云端**：可选注册登录。本机继续优先读写，登录后自动同步；版本冲突时可选择保留本机或云端。
- **公开主页**：访问 `/u/<slug>` 即可查看分享者的实时主页；隐藏的网址、分组、分类、收藏夹与邮箱不会公开。

## 技术栈

- Vite 6 + React 19 + TypeScript
- Tailwind CSS v4
- shadcn/ui 风格组件 + Radix UI + Lucide React
- Cloudflare Workers Static Assets + Hono
- Cloudflare D1（用户、Session、主页快照、媒体索引）
- Cloudflare R2（自定义图片/视频）
- Zod（本地数据校验）
- idb-keyval（IndexedDB 文档与媒体存储）

## 扩展小组件

工具页的小组件按规范放在 `src/widgets/components/<id>/`，构建时自动扫描 `widget.config.ts` 注册。字段说明、数据迁移、网络缓存与测试要求见 [小组件规范](docs/widget-spec.md)。

目录职责、依赖方向、状态归属与文件拆分规范见 [前端架构](docs/architecture.md)。

## 开发与发布流程

日常开发遵循 [AI Coding 规范](AI_CODING.md) 与根目录 [AGENTS.md](AGENTS.md)：

- 所有开发都在 `dev` 分支完成。AI 可以创建清晰的本地提交，并且只允许快进推送到 `origin/dev`；不得直接修改或推送 `main`、主动合并 `dev → main`、推送其他分支或 Tag、创建 Release 或发布 Chrome 扩展。
- 提交标题必须使用中文 Conventional Commits，格式为 `<type>(<scope>)!: 中文描述`，例如 `feat(settings): 重新设计关于模块`。`commit-msg` hook 会拒绝英文描述、未知类型和格式错误的提交。
- 仓库所有者检查改动后运行 `./puss.command`。脚本要求工作树干净并同步 `origin/main`，交互选择 `patch`、`minor`、`major` 或自定义 `X.Y.Z`，自动同步 `package.json` 与 `package-lock.json` 版本，执行完整验证和扩展构建，创建 `chore(release): 发布 vX.Y.Z` 提交，再根据本次提交提炼中文合并标题与完整变更清单，以 `--no-ff` 合并 `dev → main`。
- 版本提升时，脚本会先让本地 `dev` 与本次 `main` 合并提交保持一致，再创建指向该提交的 `vX.Y.Z` 注释 Tag，并使用 `git push --atomic` 同时推送 `main`、`dev` 与 Tag；纯文档选择 `skip` 时原子推送 `main` 与 `dev`，不创建 Tag。
- `package.json` 的 `version` 是唯一版本源。GitHub Actions 只会在 `main` 上的版本严格高于推送前版本时执行统一 Release：创建或校验 Tag、分别打包，再发布 Cloudflare、GitHub Pages、GitHub Release 与 Chrome 应用商店；纯文档合并不会触发发布。
- 首次克隆可执行 `npm run hooks:install`（直接运行 `./puss.command` 也会自动安装）。hooks 只放行 `dev → origin/dev` 的普通快进推送，阻止向 `main`、Tag 或其他分支推送，以及绕过发布脚本的原子发布。
- GitHub 仓库对 `main` 的分支保护应与本地 hooks 同时启用：非管理员只能通过 PR 合并，禁止强推和删除，仓库管理员保留手动运行 `./puss.command` 所需的绕过权限。配置与限制见 [GitHub 主分支保护](docs/github-main-protection.md)。
- 发布成功后，GitHub Release 的 `flyleaf-extension-v<版本>.zip` 可用于手动加载；Chrome 应用商店上架仍取决于 Google 审核。

`Frontend CI` 在 `dev` 推送和面向 `main` 的 PR 中分别展示“代码检查”“网页构建”“扩展构建”“资源预算与冒烟”“浏览器端到端”Job；它不访问生产、不部署。预算阈值、安全响应头的平台限制和本地复现命令见[开发质量门禁](docs/quality-gates.md)。

## 本地运行

只使用本地功能时，不需要 D1、R2 或任何环境变量：

```bash
npm install
npm run dev
```

默认地址：`http://localhost:5173`

如果要在本机调试注册、登录、同步和分享，需要同时启动 Vite 与 Worker：

```bash
npm run build
npm run db:migrate:local
npm run dev:worker
```

另开一个终端：

```bash
npm run dev
```

Vite 会把 `/api` 代理到 `http://127.0.0.1:8787`。未启动 Worker 时，页面会把账户状态视为未登录，本地功能仍可正常使用。

## Cloudflare 初始化

### 1. 创建 D1

```bash
npx wrangler d1 create flyleaf
```

将命令输出的 `database_id` 填入 `wrangler.jsonc`。当前仓库已填入本项目生产环境使用的 D1 ID；如果你 fork 到自己的账号，请替换为自己的 ID。

### 2. 创建 R2

```bash
npx wrangler r2 bucket create flyleaf-media
```

### 3. 执行数据库迁移

```bash
npm run db:migrate:remote
```

### 4. 本地登录 Cloudflare

```bash
npx wrangler login
```

### 5. 部署

生产发布统一通过仓库根目录的 `./puss.command` 完成，详见[开发与发布流程](#开发与发布流程)。它会在验证通过后升级版本、合并 `dev → main`，并在版本提升时创建发布 Tag 后原子推送，触发 GitHub Actions。

仅在本机排查部署问题时，仍可运行 `npm run deploy`；它会先执行类型检查与前端构建，再由 Wrangler 发布当前工作区，不创建版本、GitHub Release 或 Chrome 扩展提交。

## GitHub Actions 自动部署

仓库使用统一的 `.github/workflows/release.yml`。当 `./puss.command` 提升 `package.json` 版本并推送到 `main` 后，同一个 Release run 会依次执行：

1. 版本检查：确认版本严格提升。
2. 代码检查：运行完整项目验证。
3. 创建或校验 Tag：在任何打包和部署之前确保 `vX.Y.Z` 指向当前 `main` 提交。
4. 分别打包 Cloudflare 网页、GitHub Pages 静态站与浏览器扩展。
5. 发布门禁确认三个平台全部打包成功，且 `main` 没有前进到更高版本。
6. 分别发布 Cloudflare、GitHub Pages、GitHub Release 与 Chrome 应用商店。

Actions 页面会把这些阶段显示为独立 Job，便于直接定位失败环节。Cloudflare Job 会执行远端 D1 迁移、同步 R2 动态壁纸、同步可选 Secret，最后发布 Worker。

在 GitHub 仓库的 `Settings → Secrets and variables → Actions` 中配置：

| Secret | 必填 | 说明 |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | 是 | 需要 Workers Scripts、D1 与 R2 编辑权限；使用自定义域时再加 Workers Routes |
| `CLOUDFLARE_ACCOUNT_ID` | 是 | Cloudflare Account ID |
| `CHROME_WEB_STORE_EXTENSION_ID` | 否 | 商店扩展 ID；配置后 Worker 会允许该扩展完成登录授权 |
| `VITE_TURNSTILE_SITE_KEY` | 否 | Turnstile 前端 Site Key，构建时写入 |
| `TURNSTILE_SECRET` | 否 | Turnstile 服务端 Secret |

API Token 可在 Cloudflare Dashboard 的 `My Profile → API Tokens → Create Token` 创建。推荐直接选择「编辑 Cloudflare Workers」模板，再额外添加当前账户的 `D1: 编辑` 权限；只有绑定自定义域或路由时才需要 `Workers Routes: 编辑`。为降低泄露风险，建议给 Token 设置有效期并定期轮换。

首次部署前仍需手动创建 D1 与 R2，并把真实 `database_id` 提交到 `wrangler.jsonc`。

配置完成后，通过 `./puss.command` 严格提升版本并合并到 `main` 会自动发布。仅文档合并、未提升版本的合并或未改变版本的 `package.json` 提交会在版本检查 Job 中被跳过。统一 Release 使用同一并发组串行执行，避免多个版本同时发布。

Chrome 应用商店的构建、GitHub Release、上传与提审已并入统一 Release 流程，分别显示为“打包浏览器扩展”“发布 GitHub Release”“发布 Chrome 应用商店”Job。完整配置见 [Chrome 扩展自动发布](docs/chrome-extension-release.md)。

## GitHub Pages 静态版

统一 `.github/workflows/release.yml` 还会把同一套界面构建为纯静态站点并发布到 GitHub Pages：

```text
https://jiangbkvir.github.io/flyleaf/
```

静态版使用 `VITE_STATIC_MODE=true` 构建，特点：

- 不需要后端、注册或登录，打开即可使用。
- 设置、搜索引擎与网址保存在当前浏览器的 `localStorage`；备忘录、待办、工具布局与必应缓存保存在 IndexedDB。
- 隐藏登录、云端同步和公开主页入口，不发起 `/api` 请求。
- 壁纸、必应快照等资源自动适配仓库子路径。

在 GitHub 仓库的 `Settings → Pages` 中把 Source 设置为 `GitHub Actions` 后，通过 `./puss.command` 严格提升版本并合并到 `main` 会自动发布；未升版本的合并不会触发。发布动作在 Release run 的“发布 GitHub Pages”Job 中执行。

## Turnstile（可选）

不配置 Turnstile 也能注册和登录；配置后会启用人机验证。

- 前端本地开发：在 `.env.local` 写入 `VITE_TURNSTILE_SITE_KEY=...`
- Worker 本地开发：在 `.dev.vars` 写入 `TURNSTILE_SECRET=...`
- 线上：在 Cloudflare Worker 中设置 `TURNSTILE_SECRET`，并在构建环境提供 `VITE_TURNSTILE_SITE_KEY`

示例文件见 `.env.example` 与 `.dev.vars.example`。

## 数据与同步规则

### 未登录

所有数据只保存在当前浏览器。首屏需要的轻量数据同步读取 `localStorage`，体积较大或可延后加载的数据异步读取 IndexedDB：

| 数据 | 位置 |
| --- | --- |
| 设置、布局、当前壁纸 | `localStorage` · `flyleaf.v1.settings` |
| 分类、分组、网址 | `localStorage` · `flyleaf.v1.sites` |
| 搜索引擎与排序 | `localStorage` · `flyleaf.v1.engines` |
| 备忘录、待办 | `IndexedDB` · `flyleaf-documents/documents` · `board` |
| 工具页布局与卡片配置 | `IndexedDB` · `flyleaf-documents/documents` · `tools` |
| 必应壁纸缓存 | `IndexedDB` · `flyleaf-documents/documents` · `bing` |
| 看板面板位置与待办视图偏好 | `localStorage` · `flyleaf.v1.panel`、`flyleaf.v1.todos-view` |
| 本机上传的图片/视频壁纸 | `IndexedDB` · `flyleaf-media/files` |
| 动态壁纸视频缓存 | `IndexedDB` · `flyleaf-wallpaper-cache/videos` |

旧版本存放在 `localStorage` 的看板、工具数据与必应缓存会在首次读取时自动迁移；只有 IndexedDB 写入成功后才删除旧键。IndexedDB 文档使用修订号做并发写入检查，并在跨标签页冲突时按字段合并；不可用或内容损坏时回退旧数据，写入失败也会保留带时间与代际标记的 `localStorage` 回退副本。页面隐藏时会先把待保存内容写入回退副本。看板和工具完成异步水合前，页面不会把空数据写回本地，也不会自动同步到账户；水合结果本身不会触发二次写入。跨标签页重置会提升代际、取消待执行的防抖写入并清空旧状态；重置清理失败时保留现有数据并提示重试。清除浏览器站点数据会同时清除以上内容；跨设备或换浏览器前，请先导出备份。

### 登录后

- 本机仍优先读写，修改后约 900ms 防抖同步到 D1。
- 自定义媒体优先从本机 IndexedDB 读取，缺失时回退到 `/api/media/:id`。
- 同一账户多设备同时修改时，使用版本号检测冲突，不会静默覆盖。
- 每个账户媒体配额 500MB；单张图片上限 15MB，单个视频上限 50MB。
- 主页 JSON 上限 2MB。

### 公开主页

- 只有主动开启分享并设置 slug 后，`/u/<slug>` 才可访问。
- 公开页实时读取 D1，不使用静态快照。
- 隐藏的分类、分组、网址、收藏夹与账户邮箱不会返回给访问者。
- 关闭分享后，公开地址立即返回 404。
- 自定义壁纸通过公开媒体接口读取；媒体访问权限跟随主页公开状态。

## 备份与恢复

- **导出备份**：下载包含设置、搜索引擎、分类与网址的 JSON。
- **导入备份**：支持覆盖导入与合并导入。
- **导入 Chrome 书签**：支持 Chrome 导出的书签 HTML，文件夹会转换为分类与分组，同名分类自动合并，重复网址跳过。
- 本机上传的图片/视频体积较大，不写入 JSON 备份；换设备后需要重新选择媒体文件。
- 「恢复默认设置与数据」会清除全部本地数据并刷新页面，不会自动删除云端数据。

## 可用命令

```bash
npm run dev              # 前端开发服务器
npm run dev:worker       # Cloudflare Worker 本地开发
npm run hooks:install    # 启用提交信息、分支与推送门禁
npm run version:check    # 校验 package.json 与 package-lock.json 版本一致
npm run build            # 类型检查并构建生产包
npm run build:extension  # 构建独立 MV3 扩展到 dist-extension/
npm run preview          # 预览生产构建
npm run preview:headers  # 本地预览并应用 dist/_headers
npm test                 # 运行 Vitest
npm run test:e2e         # Chromium 首页与设置交互检查
npm run budget:check     # 检查入口 JS/CSS 压缩体积预算
npm run smoke            # 启动本地预览并检查资源及安全响应头
npm run lint             # ESLint
npm run verify           # 校验版本并运行测试、构建、ESLint 与 Worker 类型检查
npm run wallpapers       # 重新生成官方 SVG 壁纸
npm run db:migrate:local # 本地 D1 迁移
npm run db:migrate:remote # 远端 D1 迁移
npm run typecheck:worker # Worker 单独类型检查
npm run deploy           # 构建并发布到 Cloudflare
./puss.command           # 手动升级版本、合并 dev → main 并发布
```

## 目录结构

```text
src/
  app/               组合根：路由、首页与应用外壳
  components/        通用展示组件与 shadcn/ui
  config/            默认设置、搜索引擎、种子网址、主题与壁纸清单
  features/          账户、书签、时钟、公开页、搜索、设置、工具、壁纸
  lib/
    api/             外部接口客户端
    model/           跨 feature 的领域规则
    storage/         localStorage + IndexedDB 文档、备份、schema 与媒体存储
    format/          日期与展示格式化
    platform/        runtime 与导航适配
    ui/              UI 工具
  store/
    app/             应用 Provider、持久化、备份与 slices
    account/         账户会话、同步、冲突与 marker
  styles/            tokens、基础样式、表面、动效与 Markdown
  widgets/
    components/      每个小组件一个固定目录（配置、正文、可选设置）
    frame/           仪表盘卡片外壳
    kit/             小组件共享 hook 与状态组件
  types/             TypeScript 类型
worker/
  index.ts           Hono API 与静态资源入口
  auth.ts            PBKDF2 密码、Session、限流与 Turnstile
  data.ts            数据校验与公开数据过滤
migrations/
  0001_init.sql      D1 表结构
  0002_extension_auth_codes.sql  扩展授权码表
.githooks/
  pre-commit         阻止在非 dev 分支提交
  commit-msg         校验中文 Conventional Commits
  pre-push           普通只允许 dev；发布只允许脚本授权
scripts/
  commit-message.mjs 提交信息格式与中文校验
  release.mjs        版本校验、递增与部署判定
  setup-hooks.sh     安装仓库 Git hooks
  build-extension.mjs 构建扩展并注入统一版本
puss.command         手动发布入口（dev → main）
AI_CODING.md         AI 编码、验证与发布规范
docs/
  github-main-protection.md  GitHub 服务端 main 分支保护
.github/workflows/
  ci.yml             dev 与 PR 的多 Job 质量检查与构建，不部署
  release.yml        Tag 门禁、打包与 Cloudflare / Pages / Release / Chrome 商店发布
public/
  data/              必应壁纸离线快照
  wallpapers/        官方与动态壁纸
```

## 安全说明

- 密码使用 PBKDF2-SHA256、随机盐与 10 万次迭代存储，不保存明文；10 万次是 Cloudflare Workers WebCrypto 支持的上限。
- Session 存在 D1，浏览器只保存 HttpOnly、SameSite=Lax 的随机 Token Cookie；HTTPS 下启用 Secure。
- 登录与注册接口按 IP 限流。
- 写接口校验同源 Origin。
- 公开主页与公开媒体均有服务端权限检查。

## 首版限制

- 不验证邮箱真实性，不提供找回密码。
- 暂不支持 GitHub / Google 等 OAuth 登录。
- 不提供云端历史版本恢复；发生冲突时只在本机与当前云端版本之间选择。
- 媒体文件不会进入 JSON 备份，也不会随“恢复默认”自动删除。

## 壁纸与素材

- 官方壁纸为项目自制 SVG 矢量素材，位于 `public/wallpapers/official/`。
- 必应壁纸通过公开接口获取，失败时使用 `public/data/bing-wallpapers.json` 构建快照，版权归 Bing 及原作者所有。
- 动态壁纸使用站点内置 MP4，加载失败时自动降级为封面图。
- 网址与搜索引擎图标优先使用 `icon.horse`，失败后回退 DuckDuckGo 图标服务，再失败则显示首字色块。
