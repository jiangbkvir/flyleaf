# 开发质量门禁与发布

开发检查与正式发布使用两条独立流程。日常代码在 `dev` 上开发；`Frontend CI` 只检查和构建，不写入 Cloudflare、GitHub Pages、GitHub Release 或 Chrome 商店。仓库所有者检查 `dev` 后手动执行 `./puss.command`，由脚本统一升级版本、合并、创建发布 Tag，并原子推送 `main`、`dev` 与 Tag。

## 触发规则

| 入口 | 触发条件 | 结果 |
| --- | --- | --- |
| 本地 `pre-commit` | 普通 `dev` 提交，以及发布脚本允许的 `main` 合并 | 普通提交运行全量 `npm test`；发布脚本内部提交仅在 Git 树与已验证结果完全一致时复用本次发布前验证，否则拒绝提交 |
| 本地 `pre-push` | 普通模式只接受当前 `dev` 到 `origin/dev` 的快进推送；发布模式由 `puss.command` 设置专用授权 | 普通推送拒绝 `main`、Tag、其他引用、删除与非快进；发布模式继续校验 `main + dev + Tag` 原子推送 |
| `Frontend CI` | 面向 `main` 的 PR，或手动触发 | 分别执行“代码检查”“网页构建”“扩展构建”“资源预算与冒烟”“浏览器端到端”；不部署 |
| 统一 Release | `main` 的 `package.json` 发生变化，且版本严格高于推送前版本 | 代码检查 → 创建或校验 `vX.Y.Z` Tag → 分别打包 → 全部打包成功且 main 版本未前进 → 发布 Cloudflare、GitHub Pages、GitHub Release 与 Chrome 应用商店 |
| 纯文档合并 | `puss.command` 选择不升级版本 | 合并到 `main` 并同步 `dev`，不创建 Tag，不部署 |

`package.json` 的 `version` 是唯一版本源，当前固定版本同时用于网站、扩展 manifest、Tag、Release 和安装包名称。不要通过 Actions 运行编号或时间临时生成版本。`package-lock.json` 根版本由版本脚本同步，AI 不手工修改版本号。版本提升时，`puss.command` 会根据本次 `dev` 提交自动生成中文合并标题与完整变更清单，先把本地 `dev` 指向 `main` 合并提交，再创建指向该提交的注释 Tag，并用 `git push --atomic` 同时推送 `main`、`dev` 与 Tag；`pre-push` 会要求 `dev` 与 `main` 指向同一个提交，并校验远程快进关系。同名 Tag 指向其他提交时发布流程失败，禁止覆盖。

普通推送 `dev` 不触发任何 GitHub Actions 流水线。发布脚本原子更新 `main` 与 `dev` 时，`dev` 分支也不会触发流水线；只有 `main` 上符合版本条件的提交启动一次统一 Release。

三个平台的打包 Job 全部成功后，统一“发布门禁”会重新读取 `origin/main`：只有当前发布提交仍在 `main` 历史中、且 `main` 的 `package.json` 版本仍等于本次发布版本时，才会启动任何平台部署。任一打包失败都会阻止所有部署；旧运行重跑时若 `main` 已升级到更高版本，也只保留打包产物并跳过部署，避免旧版本覆盖新版本。

## 测试分层

| 层级 | 重点 | 典型位置 | 合并要求 |
| --- | --- | --- | --- |
| 业务规则 | 状态转换、边界条件、失败路径、数据隔离 | `src/test/*-model`、store/feature 单测、`worker/*.test.ts` | 全量通过 |
| 产品交互 | 用户可见流程、表单反馈、键盘与只读行为 | Testing Library 组件测试、`e2e/` | 单测全量通过；可见交互变更补 E2E |
| 工程契约 | 版本源、测试发现、模块边界、组件目录、提交门禁 | `src/test/quality-gates.test.ts`、`scripts/*.test.mjs` | 全量通过 |

本地普通提交门禁只运行 Vitest，以保证反馈速度；`npm run verify` 与面向 `main` 的 PR／手动 `Frontend CI` 继续执行构建、Lint、Worker 类型检查、扩展构建、预算、E2E 和冒烟。CI 将这些检查拆成独立 Job，便于从 Actions 页面直接定位失败环节。任一层失败都不得通过 `--no-verify`、`.only` 或删除测试绕过。

`./puss.command` 在合并前完整执行一次 `npm run verify` 与扩展构建。脚本创建版本提交或执行 `main` 合并时，会把当前待提交的 Git 树哈希交给 `pre-commit`；只有哈希与本轮已验证代码树一致才复用结果，任何代码变化都会让提交失败并要求重新发布。普通提交不经过这条缓存路径，仍运行全量 `npm test`。

新增业务功能、交互、接口或可配置能力时，必须在同一任务中补充对应单元测试，覆盖正常路径、关键边界与失败路径。没有配套测试的功能改动不得提交或合并。普通提交的全量 `npm test` 与正式发布前 `./puss.command` 执行的 `npm run verify` 是强制前置条件；任一测试失败都会阻止提交和正式打包发布。

GitHub Actions 中的官方 Action 使用 Node.js 24 运行时；artifact 上传与下载固定使用 `actions/upload-artifact@v7` 和 `actions/download-artifact@v8`，避免 GitHub 将 Node.js 20 Action 强制迁移时产生弃用告警。`release-workflows.test.ts` 会校验两个 workflow 不重新引入旧主版本。

Cloudflare token 只传给统一 Release 中负责远程 Wrangler / R2 操作的发布 Job；依赖安装、代码检查、打包、Lint 与浏览器检查都不读取此 token。CI workflow 没有任何部署 Secret。正式 Cloudflare Job 会在 D1 迁移后调用 `scripts/sync-wallpapers.mjs --remote --prune-dist` 同步官方动态壁纸到 R2，并从构建产物删除重复视频，再发布 Worker。Worker 读取的 R2 对象键固定为 `wallpapers/dynamic/video/<文件名>`，不能把桶名写进对象键；Wrangler CLI 上传时会把 `wrangler.jsonc` 中绑定的桶名作为 `<桶名>/<对象键>` 前缀。`scripts/wallpaper-media.test.mjs` 会校验上传目标、桶配置与 Worker 读取路径一致。

## 本地验证

```bash
npm run verify
npm run build:extension
npm run budget:check
npx playwright install chromium
npm run test:e2e
npm run smoke
```

`verify` 保持版本校验、Vitest、生产构建、ESLint、Worker 类型检查这组原有门禁。后面三个命令由 CI 独立执行，便于分别定位预算、真实浏览器交互或资源响应失败。首次运行 E2E 前安装 Chromium；CI 使用 `--with-deps` 同时安装系统依赖。

Playwright 自动启动端口 4173 的本地 Vite，不依赖 Worker、生产账号或外部接口。用例覆盖首页搜索框、`/` 聚焦、设置抽屉与明暗切换。网络 mock 隔离账号接口和外部资源；失败保留 trace 与截图到 `test-results/`，这些文件不提交到仓库。

## 入口资源预算

`npm run budget:check` 从构建后的 `dist/index.html` 读取入口 JS 与 CSS，报告 raw、gzip 和 brotli 大小；目前预算如下。

| 资源 | gzip 上限 | brotli 上限 |
| --- | --- | --- |
| 每个入口 JS | 480 KiB | 380 KiB |
| 每个入口 CSS | 24 KiB | 20 KiB |

gzip 使用 level 9，brotli 使用 quality 11。预算只针对 HTML 直接引用的模块入口和样式表，按需加载的页面、组件、图片、视频不计入此指标。基线原入口约为 429.3 KiB gzip / 337.9 KiB brotli，CSS 约为 16.4 KiB gzip / 13.6 KiB brotli，阈值保留一小段升级余量。

可以通过 `--dist <目录>` 检查其他构建目录。临时诊断可设置 `BUNDLE_JS_GZIP_KIB`、`BUNDLE_JS_BROTLI_KIB`、`BUNDLE_CSS_GZIP_KIB`、`BUNDLE_CSS_BROTLI_KIB`；正式调整应修改脚本默认值、说明体积变化原因并更新本文件，不要在 CI 中隐式放宽阈值。后续优化稳定后应逐步收紧预算。

## 本地冒烟与响应头

`npm run smoke` 启动一个只绑定 `127.0.0.1:4174` 的轻量预览服务器，读取 `dist/_headers`，验证首页、模块入口、CSS、favicon 的响应和安全头，结束后自动关闭。缺失的静态资源返回 404，避免 SPA fallback 的 HTML 掩盖资源路径错误。它只检查本地构建，不访问生产环境。

需要手动查看响应时可运行：

```bash
npm run preview:headers
node scripts/smoke-check.mjs --url http://127.0.0.1:4174/
```

`public/_headers` 会被复制到 `dist/`，提供 CSP、`nosniff`、禁止嵌入、Referrer-Policy 和 Permissions-Policy。CSP 允许现有 Turnstile 脚本及 iframe；图片、媒体与连接允许 HTTPS，以兼容自定义壁纸、站点图标和 60s 接口地址。React 动态 style 所需的内联样式单独保留；远程普通脚本、object 和外部框架嵌入不允许执行。天气组件仍可请求本页定位权限，摄像头和麦克风未启用。

该文件只作用于 Cloudflare Static Assets 返回的资源。Worker 自行生成的 API、R2 等响应需在 Worker 中设置响应头；GitHub Pages 不识别 `_headers`，不能把本地 smoke 通过等同于 Pages 已具备这些头。扩展的 CSP 由 MV3 manifest 单独管理。轻量预览服务器模拟本仓库使用的路径规则，用于本地验证，不是完整的 Cloudflare 配置解析器或生产服务器。

## 完成要求

门禁失败时修复根因，不使用 `--no-verify`、禁用架构约束或伪造发布环境变量绕过。浏览器检查新增、修改可见交互时再补充有意义的场景；外部接口不稳定应通过 mock 隔离，真实服务的可用性另外检查。AI 只能按任务授权推送 `origin/dev`，不运行发布脚本，不推 `main`，不创建 Tag 或 Release；正式发布由仓库所有者手动运行 `./puss.command`。GitHub 服务端保护与无法由仓库配置区分的边界见 [GitHub 主分支保护](github-main-protection.md)。
