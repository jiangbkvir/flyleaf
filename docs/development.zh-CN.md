# 扉页开发指南

[English](./development.md) | [简体中文](./development.zh-CN.md)

本文覆盖本地启动、仓库命令、模块目录、小组件与 i18n 规范、分支规则、发布流程以及 CI 门禁。生产环境配置不属于本文范围：Cloudflare、D1/R2、Secrets、GitHub Pages 与扩展发布见[部署指南](./deployment.zh-CN.md)。存储、同步、备份与安全边界见[数据与安全](./data-and-security.zh-CN.md)。

架构、小组件、质量门禁、分支保护、Chrome 扩展与 AI 规范等深度文档目前为简体中文；部署与数据指南为双语。

## 本地运行

请使用与 `Frontend CI` 一致的 Node.js 22。首次安装依赖并启动前端：

```bash
npm install
npm run dev
```

打开 `http://localhost:5173`。

### 前端与 Worker

账户、同步与分享功能需要 Worker API。`wrangler.jsonc` 会读取 `./dist`，因此先构建静态资源，再初始化本地 D1 并启动 Wrangler：

```bash
npm run build
npm run db:migrate:local
npm run dev:worker
```

另开一个终端启动 Vite：

```bash
npm run dev
```

Vite 会把 `/api` 代理到 `http://127.0.0.1:8787`。未启动 Worker 时，仅使用本地功能仍可正常工作。

### 可选 Turnstile

Turnstile 对登录和注册是可选的。本地配置使用以下变量：

| 文件 | 变量 | 用途 |
| --- | --- | --- |
| `.env.local` | `VITE_TURNSTILE_SITE_KEY` | 嵌入 Vite 前端的公开站点密钥 |
| `.dev.vars` | `TURNSTILE_SECRET` | Worker 侧校验密钥 |

请从 `.env.example` 与 `.dev.vars.example` 复制模板；不得提交 `.env.local`、`.dev.vars` 或真实凭据。生产凭据配置见[部署指南](./deployment.zh-CN.md)。

## 可用命令

下表列出 `package.json` 中的全部脚本。`prebuild` 与 `prebuild:extension` 是生命周期钩子，其余条目是正常命令入口。

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 在 `http://localhost:5173` 启动 Vite 前端。 |
| `npm run dev:worker` | 在 `8787` 端口启动 Wrangler Worker。 |
| `npm run hooks:install` | 安装仓库 Git hooks。 |
| `npm run version:check` | 校验版本元数据与唯一版本源。 |
| `npm run prebuild` | 网页构建前自动运行 `version:check` 的生命周期钩子。 |
| `npm run build` | 类型检查并生成 `dist/` 生产构建。 |
| `npm run prebuild:extension` | 扩展构建前自动运行 `version:check` 的生命周期钩子。 |
| `npm run build:extension` | 构建并校验 `dist-extension/` 中的 MV3 扩展。 |
| `npm run lint` | 运行 ESLint，包括模块边界规则。 |
| `npm run verify` | 依次运行 `version:check`、`test`、`build`、`lint` 与 `typecheck:worker`。 |
| `npm run preview` | 使用 Vite preview 预览生产构建。 |
| `npm run preview:headers` | 启动应用 `_headers` 行为的静态预览服务器。 |
| `npm run smoke` | 检查生产构建资源与响应头。 |
| `npm run test` | 运行一次 Vitest。 |
| `npm run test:e2e` | 运行 Playwright 测试；Playwright 会在 `4173` 端口启动应用。 |
| `npm run test:watch` | 以 watch 模式运行 Vitest。 |
| `npm run budget:check` | 检查入口 JavaScript 与 CSS 体积预算。 |
| `npm run wallpapers` | 重新生成官方壁纸 SVG 资源。 |
| `npm run db:migrate:local` | 对本地 D1 应用迁移。 |
| `npm run db:migrate:remote` | 对远程 D1 应用迁移。 |
| `npm run deploy` | 执行生产构建与 `wrangler deploy`；仅用于本地排障。 |
| `npm run typecheck:worker` | 使用 `tsconfig.worker.json` 检查 Worker 类型。 |

在类 CI 的干净环境中使用 `npm ci` 按锁文件安装依赖。手动发布入口及其 `--help` 用法见[发布流程](#发布流程)。

## 目录结构

主要工作区路径如下：

```text
.
├── src/
│   ├── app/
│   ├── components/
│   ├── config/
│   ├── features/
│   │   ├── account/
│   │   ├── admin-notes/
│   │   ├── board/
│   │   ├── bookmarks/
│   │   ├── clock/
│   │   ├── header/
│   │   ├── public/
│   │   ├── search/
│   │   ├── settings/
│   │   ├── tools/
│   │   └── wallpaper/
│   ├── lib/
│   │   ├── api/
│   │   ├── format/
│   │   ├── i18n/
│   │   │   └── messages/
│   │   ├── model/
│   │   ├── platform/
│   │   ├── storage/
│   │   └── ui/
│   ├── store/
│   │   ├── app/
│   │   │   └── slices/
│   │   └── account/
│   ├── styles/
│   ├── test/
│   ├── types/
│   └── widgets/
│       ├── registry.ts
│       ├── components/<id>/
│       │   ├── widget.config.ts
│       │   ├── body.tsx
│       │   ├── settings.tsx
│       │   └── i18n/
│       │       ├── zh-CN.ts
│       │       ├── zh-TW.ts
│       │       ├── en-US.ts
│       │       └── ja-JP.ts
│       ├── frame/
│       └── kit/
├── worker/
│   └── index.ts
├── migrations/
│   ├── 0001_init.sql
│   ├── 0002_extension_auth_codes.sql
│   ├── 0003_rate_limits.sql
│   ├── 0004_admin_notes.sql
│   └── 0005_admin_notes_style.sql
├── scripts/
├── shared/
├── public/
│   ├── _headers
│   ├── locale-init.js
│   ├── privacy-locale.js
│   ├── privacy.html
│   └── wallpapers/
├── extension/
│   ├── manifest.json
│   ├── background.js
│   └── _locales/
│       ├── en/messages.json
│       ├── ja/messages.json
│       ├── zh_CN/messages.json
│       └── zh_TW/messages.json
├── e2e/
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── release.yml
├── .githooks/
├── docs/
├── package.json
├── package-lock.json
├── vite.config.ts
├── wrangler.jsonc
├── playwright.config.ts
├── puss.command
├── AI_CODING.md
├── AGENTS.md
├── README.md
└── README.zh-CN.md
```

- `src/app/` 是路由、Provider 与首页壳层的组合根。
- `src/features/` 负责用户可见的业务流程；跨 feature 引用必须通过 `src/features/<name>/index.ts`。
- `src/widgets/` 包含自动注册表、小组件私有语言包、卡片外壳与共享 kit。
- `src/lib/` 包含共享 API、i18n、领域模型、存储、格式化、平台适配与 UI 工具；`src/store/` 负责应用状态与账户状态。
- `worker/` 是 Hono/Cloudflare Worker 入口，`migrations/` 是按顺序执行的 D1 schema 迁移。
- `extension/` 是 MV3 扩展源码及其本地化清单；`public/` 包含复制到网页构建的静态资源。
- `.github/workflows/ci.yml` 与 `.github/workflows/release.yml` 是 CI 与统一 Release 契约；`.githooks/` 提供本地提交与推送门禁。

依赖方向必须保持为 `app → features → widgets → components → lib → types`，底层不得反向引用上层。`components` 不得依赖 store，`lib` 不得依赖 `store`、`features`、`widgets` 或 `components`。持久化统一使用 `src/lib/storage/` 或领域数据模块；小组件不得直接写 `localStorage`。

## 小组件与 i18n 规范

### 固定目录

每个小组件必须独占一个固定文件夹，文件夹名严格等于组件 `id`：

```text
src/widgets/components/<id>/
  widget.config.ts
  body.tsx
  settings.tsx
  i18n/
    zh-CN.ts
    zh-TW.ts
    en-US.ts
    ja-JP.ts
```

- `widget.config.ts` 必需，默认导出 `defineWidget({...})`。`registry.ts` 会扫描 `components/*/widget.config.ts`；不得手工登记注册表、恢复 `defs/`，也不得为每个组件单独增加路由或菜单。
- `body.tsx` 必需，默认导出卡片正文；配置必须通过 `lazy(() => import('./body'))` 按需加载。`settings.tsx` 可选。
- 文件夹名必须等于 kebab-case 组件 `id`。`id` 发布后保持稳定，并用于存储、默认布局与翻译查找。
- `widget.config.ts` 只声明稳定元数据与数据行为，不写死标题或说明。`meta.title` 与 `meta.description` 必须放在组件语言包中。

### 翻译规则

- 每个组件必须独占 `i18n/zh-CN.ts`、`i18n/zh-TW.ts`、`i18n/en-US.ts` 与 `i18n/ja-JP.ts` 四份语言包。不得复用其他组件语言包，也不得把组件文案集中到公共语言包。
- `zh-CN.ts` 是源语言，也是 TypeScript key 类型源。正文、设置与组件私有子模块必须调用：

```tsx
import { useWidgetI18n } from '@/lib/i18n'
import type zhCNMessages from './i18n/zh-CN'

function WidgetBody() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('<widget-id>')
  return <span>{t('meta.title')}</span>
}
```

- 四份语言包必须拥有完全一致的 key、插值名称、复数类别、`meta.title` 与 `meta.description`。缺失、多余或空白的用户可见文案都属于契约失败。
- 共享 `src/widgets/kit/` 只接收组件入口传入的 `MessageTranslator`。不得让 kit 接收 `widgetId` 后自行查包，也不得使用 `useWidgetText` 或其他静默回退到公共文案的路径。
- 应用支持 `zh-CN`、`zh-TW`、`en-US` 与 `ja-JP`；源语言为 `zh-CN`，未知浏览器语言回退到 `en-US`。
- 持久化值与领域值必须保持稳定，只通过稳定 ID 查找显示翻译；不得翻译存储 ID、URL、用户输入或 API 字段。
- 直接调用 `t('...')` 时由 `zh-CN.ts` 推导 key 类型。`src/test/i18n-contract.test.ts` 校验四语 key 完整性，`src/test/widget-registry-contract.test.ts` 校验每个组件直连自己的类型化语言包。
- 调用外部接口的组件必须提供可见的 `WidgetRefreshButton`。刷新时保留已有内容，只显示旋转/加载状态，不得替换成骨架屏。
- 新增组件只需创建目录并补测试；提交前运行 `npm test` 及相应的构建、Lint 检查。

## 分支与提交规则

- 日常开发与本地提交只在 `dev` 进行。克隆后运行 `npm run hooks:install` 启用仓库 hooks。
- AI 只允许将 `dev` 快进推送到 `origin/dev`。不得修改或推送 `main`、主动合并 `dev → main`、推送其他分支或 Tag、创建 Release，或发布到 Chrome 应用商店。
- 提交标题必须使用中文 Conventional Commits：`<type>(<scope>)!: 中文描述`。`scope` 可选，描述必须以汉字开头。允许的 `type` 为 `feat`、`fix`、`docs`、`style`、`refactor`、`perf`、`test`、`build`、`ci`、`chore` 与 `revert`。

```text
feat(settings): 重新设计关于模块
fix: 修复移动端搜索框布局
chore(release): 发布 v3.1.0
```

- `pre-commit` 拒绝 `dev` 之外的提交（发布脚本控制的 `main` 合并除外），并为普通本地提交运行全量 `npm test`。发布脚本完成一次完整验证后，只有 Git 树哈希完全一致的内部版本提交与 `main` 合并提交可以复用该结果。`commit-msg` 将提交信息校验委托给 `scripts/commit-message.mjs`。
- `pre-push` 普通模式只允许当前 `dev` 快进更新 `origin/dev`。发布推送只接受 `./puss.command` 授权的 `main`、`dev` 与 Tag 原子更新；不得手工设置 `PUSS_COMMAND_ALLOW_*` 或 `PUSS_COMMAND_VERIFIED_TREE`。
- 禁止使用 `--no-verify`、删除 hooks、篡改 `core.hooksPath` 或伪造发布环境绕过门禁。
- `package.json` 的 `version` 是唯一版本源。发布脚本会同步更新 `package.json` 与 `package-lock.json`；不得手工修改或降低发布版本。

## 发布流程

正式发布只能由仓库所有者检查 `dev` 后手动执行。`./puss.command --help` 说明交互式与非交互式选项；AI 不得运行 `./puss.command` 或任何部署命令。

正式流程如下：

1. 从干净的 `dev` 分支开始，所有目标改动均已提交，本地 hooks 已通过。
2. 选择 `patch`、`minor`、`major` 或精确的 `X.Y.Z` 版本。纯文档改动可以选择 `skip`。
3. 脚本校验工作区，同步 `package.json` 与 `package-lock.json`，并在合并前完整执行 `npm run verify` 和扩展构建。
4. 验证通过后，脚本创建 `chore(release): 发布 vX.Y.Z` 版本提交，再使用 `--no-ff` 将 `dev` 合入 `main`，将本地 `dev` 指向该合并提交，并创建附注 Tag `vX.Y.Z`。版本提交与合并提交会复用同一代码树的验证结果，不再重复执行全量单测；Git 树不一致时直接失败。
5. 版本发布通过原子推送同时更新 `main`、`dev` 与 `vX.Y.Z`。选择 `skip` 时只更新 `main` 与 `dev`，不创建 Tag，也不会触发部署。
6. 统一 Release 只在 `main` 推送修改了 `package.json` 且版本严格高于上一个 `main` 版本时执行。顺序为：版本检查、代码检查、创建或校验 Tag、分别打包、发布门禁，随后发布 Cloudflare、GitHub Pages、GitHub Release 与 Chrome 应用商店。

同名 Tag 指向其他提交时必须失败，禁止覆盖。发布 Tag 是指向发布提交的附注 `vX.Y.Z` Tag；Release 工作流使用 `flyleaf-main-release` 并发组串行运行。不得手工创建 Tag 或 Release。

`npm run deploy` 仅用于本地排障，会执行生产构建与 `wrangler deploy`，不会创建版本、Tag、GitHub Release、Pages 部署或商店提交。Cloudflare、Pages、Secrets 与扩展发布的完整契约见[部署指南](./deployment.zh-CN.md)。

## CI 与质量门禁

`Frontend CI` 定义在 `.github/workflows/ci.yml`，只在面向 `main` 的 Pull Request 或 `workflow_dispatch` 时运行。普通 `dev` 推送以及发布脚本同步更新 `dev` 都不会触发它。它是只读流程，不部署，也不读取生产密钥。

| Job | 执行内容 |
| --- | --- |
| `代码检查` | `npm ci`、`npm run version:check`、`npm test`、`npm run lint` 与 `npm run typecheck:worker` |
| `网页构建` | `npm run build`，并上传 `dist` |
| `扩展构建` | `npm run build:extension`，并上传 `dist-extension` |
| `资源预算与冒烟` | 下载网页构建，运行 `npm run budget:check` 与 `npm run smoke` |
| `浏览器端到端` | 安装 Playwright Chromium，运行 `npm run test:e2e` |

Release 工作流使用独立的检查与部署 Job，详见[部署指南](./deployment.zh-CN.md)。`npm run verify` 是主代码门禁的本地等价命令，依次运行 `version:check → test → build → lint → typecheck:worker`。

按改动范围运行本地门禁：

```bash
npm test
npm run verify
npm run build:extension
npx playwright install chromium
npm run test:e2e
npm run budget:check
npm run smoke
git diff --check
```

Playwright 在 `4173` 端口启动本地应用；`npm run smoke` 将预览检查绑定到 `127.0.0.1:4174`。每个 JavaScript 入口的预算为 `480 KiB` gzip 或 `380 KiB` brotli，每个 CSS 入口为 `24 KiB` gzip 或 `20 KiB` brotli。CI 还会检查静态构建的响应头与生产资源。

测试分为三层：

| 层级 | 典型位置 | 合并要求 |
| --- | --- | --- |
| 业务规则 | `src/test/*-model`、store/feature 单测、`worker/*.test.ts` | 全量通过 |
| 产品交互 | Testing Library 测试与 `e2e/` | 单测全量通过；可见交互变更补 E2E |
| 工程契约 | `src/test/quality-gates.test.ts`、`src/test/i18n-contract.test.ts`、`src/test/widget-registry-contract.test.ts`、`scripts/*.test.mjs` | 契约测试通过 |

不得提交 `.only`、无条件 `.skip`、空断言或删除失败测试。应修复根因，不得绕过 hooks、架构规则或已发布契约。详细门禁与安全响应头契约见[开发质量门禁](./quality-gates.md)。

## 相关文档

架构、小组件、质量门禁、分支保护、Chrome 扩展与 AI 规范等深度文档目前为简体中文；部署与数据指南为双语。

- [部署指南](./deployment.zh-CN.md)：Cloudflare 资源、D1/R2、Secrets、GitHub Pages 与统一 Release。
- [数据与安全](./data-and-security.zh-CN.md)：本地存储、同步、公开主页、备份与安全模型。
- [前端架构](./architecture.md)：模块边界、状态归属与文件职责。
- [小组件规范](./widget-spec.md)：组件注册、数据迁移、网络缓存、布局与测试。
- [开发质量门禁](./quality-gates.md)：CI Job、资源预算、冒烟检查与本地复现。
- [Chrome 扩展自动发布](./chrome-extension-release.md)：Chrome 应用商店配置与发布。
- [GitHub 主分支保护](./github-main-protection.md)：仓库保护与发布权限。
- [AI Coding 规范](../AI_CODING.md) 与 [AGENTS.md](../AGENTS.md)：编码、验证与发布约束。
