# 扉页开发约定

本文件适用于整个仓库。AI 编码与发布红线以 [AI Coding 规范](AI_CODING.md) 为准；开始修改前还必须阅读 [前端架构](docs/architecture.md) 与 [小组件规范](docs/widget-spec.md)。

## 常用命令

```bash
npm run dev              # 前端开发服务器
npm run hooks:install    # 启用提交信息、分支与推送门禁
npm test                 # Vitest
npm run test:e2e         # Playwright 产品回归
npm run build            # 类型检查与生产构建
npm run build:extension  # 构建并校验独立 MV3 扩展
npm run lint             # ESLint（含模块边界规则）
npm run typecheck:worker # Worker 类型检查
npm run verify           # 校验版本并执行测试、构建、Lint 与 Worker 类型检查
./puss.command --help    # 查看手动发布入口用法
```

## 分支与发布红线

- 日常开发与本地提交只在 `dev` 分支进行；AI 只允许将 `dev` 快进推送到 `origin/dev`，不得直接修改或推送 `main`、主动合并 `dev → main`、推送其他分支或 Tag、创建 Release 或发布 Chrome 应用商店。
- 提交标题必须使用中文 Conventional Commits：`<type>(<scope>)!: 中文描述`。`type` 仅限常规类型，描述必须以汉字开头；`commit-msg` hook 会自动拒绝不合规提交。
- `pre-commit` 会在每次本地提交前运行全量 `npm test`；任何业务、产品交互或工程契约测试失败都会拒绝提交，禁止用 `--no-verify` 绕过。
- AI 不得运行 `./puss.command`；发布只能由仓库所有者检查 `dev` 改动后手动执行。
- `pre-push` 默认只允许当前 `dev` 快进推送到 `origin/dev`；`main`、Tag 与原子发布只能由 `./puss.command` 授权，不能手工设置 `PUSS_COMMAND_ALLOW_PUSH` 绕过。
- GitHub 仓库的 `main` 分支保护必须禁止非管理员直接推送、强推和删除；管理员绕过仅用于手动运行 `./puss.command`。配置与限制见 [GitHub 主分支保护](docs/github-main-protection.md)。
- `package.json` 的 `version` 是唯一版本源。版本升级由 `puss.command` 调用版本脚本同步到 `package.json` 与 `package-lock.json`，不得夹带在业务提交中或手工降低。
- 不得使用 `--no-verify`、删除 hooks、篡改 `core.hooksPath` 或伪造 `PUSS_COMMAND_ALLOW_*` 环境变量绕过门禁。
- 版本提升时，`puss.command` 会先把本地 `dev` 指向本次 `main` 合并提交，再为该提交创建 `vX.Y.Z` 注释 Tag，并以原子推送同时更新 `main`、`dev` 与 Tag；纯文档跳过版本时不创建 Tag，但仍同步 `main` 与 `dev`。
- 只有 `main` 上的 `package.json` 版本严格提升才会触发统一 Release：版本检查、代码检查、创建或校验 Tag、分别打包，再发布 Cloudflare、GitHub Pages、GitHub Release 与 Chrome 应用商店。
- Release 的任何打包和部署都必须在 Tag 创建或校验成功后执行；同名 Tag 指向其他提交时必须失败，不得覆盖。

## 模块边界

- 保持 `app → features → widgets → components → lib → types` 的依赖方向，底层不得反向引用上层。
- 跨 feature 引用只能通过 `@/features/<name>` 的 `index.ts`，不得深引用内部文件。
- `components` 不得依赖 store；`store` 不得依赖 features/widgets/components；`lib` 不得依赖 store/features/widgets/components。
- ESLint 的 boundary 规则是硬约束，不要通过局部禁用绕过。

## 小组件目录结构

每个小组件必须独占一个固定文件夹，文件夹名严格等于组件 `id`：

```text
src/widgets/components/<id>/
  widget.config.ts   必需，默认导出 defineWidget({...})
  body.tsx           必需，默认导出卡片正文组件
  settings.tsx       可选，默认导出组件设置
  i18n/
    zh-CN.ts         必需，组件私有源语言包，同时是 t() 的类型源
    zh-TW.ts         必需，与 zh-CN key 完全一致
    en-US.ts         必需，与 zh-CN key 完全一致
    ja-JP.ts         必需，与 zh-CN key 完全一致
  ...                仅属于该组件的私有实现
```

- `registry.ts` 只扫描 `components/*/widget.config.ts`；不要手工登记组件，也不要恢复 `defs/` 入口。
- 一个配置文件只能默认导出一个组件；不再支持导出 `widgets` 数组。
- 正文通过 `lazy(() => import('./body'))` 按需加载；设置文件可直接导入。
- `defineWidget` 与注册表都会执行运行时校验：id 必须为 kebab-case，尺寸、`maxRows`、版本必须是有限正整数。
- 多个组件共用的逻辑放在 `src/widgets/kit/`，不要复制到各组件目录。
- 新增组件只需创建上述文件夹并补测试，不修改注册表、路由或菜单。

### 小组件国际化

- 每个组件必须独占 `i18n/{zh-CN,zh-TW,en-US,ja-JP}.ts` 四份语言包，不得复用其他组件语言包或把组件文案集中到公共语言包。
- 正文、设置及组件私有子模块必须直接调用 `useWidgetI18n<typeof zhCNMessages>('<组件 id>')`；`zh-CN.ts` 是 `t()` 的类型源，类型参数不得省略。
- 四语 key 必须完全一致，不允许缺失、多余或空文案；插值名称、复数类别和 `meta.title`/`meta.description` 也必须一致。新增或删除 key 时四份文件必须在同一提交中同步修改。
- 共享 `kit` 只接收组件传入的 `MessageTranslator`，不得接收 `widgetId` 后再查包，也不得使用 `useWidgetText` 或其他“找不到 key 就回退公共语言包”的静默回退路径。
- 直接调用 `t('字面量 key')` 由 TypeScript 根据 `zh-CN.ts` 校验；`src/test/i18n-contract.test.ts` 负责校验四语 key 完整性，`src/test/widget-registry-contract.test.ts` 负责校验每个组件直连自己的类型化语言包。
- 共享组件同时服务于独立看板页面时，独立页面可显式使用公共文案；组件入口必须显式传入自己的翻译函数，不能依赖共享层的隐式回退。

## 数据契约

- 不修改路由、localStorage key、备份格式、`schemaVersion: 1`、`useApp()`/`useAccount()` 公开字段，除非需求明确要求。
- 小组件 ID、默认尺寸和数据版本发布后保持稳定；结构变化要写迁移并兼容旧数据。
- 组件不直接写 `localStorage`；统一走 `lib/storage/` 或领域数据模块。

## 修改要求

- 保持现有视觉与交互，除非任务明确要求变更。
- 纯逻辑抽到 `lib/model/` 或 feature 内独立模块，并为边界条件补测试。
- 测试至少覆盖业务规则、产品交互和工程契约三层；修复缺陷必须补可复现的回归用例。
- 不得提交 `.only`、无条件 `.skip`、空断言或只验证实现细节的伪测试。
- 调用外部接口的小组件必须使用 `WidgetRefreshButton` 提供可见刷新入口；刷新时保留已有内容，仅展示旋转状态。
- 页面容器建议不超过 200 行，组件不超过 250 行，hook 不超过 150 行，纯逻辑模块不超过 250 行。
- 不新增运行时依赖；开发期工具依赖需说明理由。

## 完成标准

- 相关单测通过，旧测试不回归。
- `npm test` 全量通过；涉及可见交互时补充并通过 `npm run test:e2e`。
- `npm run verify` 通过。
- 涉及扩展、清单或发布脚本时，`npm run build:extension` 通过。
- 无新增 ESLint error；既有 warning 不应扩大。
- 涉及数据格式时，同步更新 schema、迁移、备份与公开主页测试。
