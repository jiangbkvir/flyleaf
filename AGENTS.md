# 扉页开发约定

本文件适用于整个仓库。AI 编码与发布红线以 [AI Coding 规范](AI_CODING.md) 为准；开始修改前还必须阅读 [前端架构](docs/architecture.md) 与 [小组件规范](docs/widget-spec.md)。

## 常用命令

```bash
npm run dev              # 前端开发服务器
npm run hooks:install    # 启用提交信息、分支与推送门禁
npm test                 # Vitest
npm run build            # 类型检查与生产构建
npm run build:extension  # 构建并校验独立 MV3 扩展
npm run lint             # ESLint（含模块边界规则）
npm run typecheck:worker # Worker 类型检查
npm run verify           # 校验版本并执行测试、构建、Lint 与 Worker 类型检查
./puss.command --help    # 查看手动发布入口用法
```

## 分支与发布红线

- 日常开发与本地提交只在 `dev` 分支进行；不得直接修改 `main`、执行 `git push`、创建 Tag/Release 或发布 Chrome 应用商店。
- 提交标题必须使用中文 Conventional Commits：`<type>(<scope>)!: 中文描述`。`type` 仅限常规类型，描述必须以汉字开头；`commit-msg` hook 会自动拒绝不合规提交。
- AI 不得运行 `./puss.command`；发布只能由仓库所有者检查 `dev` 改动后手动执行。
- `package.json` 的 `version` 是唯一版本源。版本升级由 `puss.command` 调用版本脚本同步到 `package.json` 与 `package-lock.json`，不得夹带在业务提交中或手工降低。
- 不得使用 `--no-verify`、删除 hooks、篡改 `core.hooksPath` 或伪造 `PUSS_COMMAND_ALLOW_*` 环境变量绕过门禁。
- 只有 `main` 上的 `package.json` 版本严格提升才会触发 Pages、Cloudflare、GitHub Release 与 Chrome 扩展发布；纯文档合并不升级版本，也不触发部署。

## 模块边界

- 保持 `app → features → widgets → components → lib → types` 的依赖方向，底层不得反向引用上层。
- 跨 feature 引用只能通过 `@/features/<name>` 的 `index.ts`，不得深引用内部文件。
- `components` 不得依赖 store；`store` 不得依赖 features/widgets/components；`lib` 不得依赖 store/features/widgets/components。
- 小组件放在 `src/widgets/defs/`，由 `registry.ts` 自动收集；不要手工登记。
- ESLint 的 boundary 规则是硬约束，不要通过局部禁用绕过。

## 数据契约

- 不修改路由、localStorage key、备份格式、`schemaVersion: 1`、`useApp()`/`useAccount()` 公开字段，除非需求明确要求。
- 小组件 ID、默认尺寸和数据版本发布后保持稳定；结构变化要写迁移并兼容旧数据。
- 组件不直接写 `localStorage`；统一走 `lib/storage/` 或领域数据模块。

## 修改要求

- 保持现有视觉与交互，除非任务明确要求变更。
- 纯逻辑抽到 `lib/model/` 或 feature 内独立模块，并为边界条件补测试。
- 调用外部接口的小组件必须使用 `WidgetRefreshButton` 提供可见刷新入口；刷新时保留已有内容，仅展示旋转状态。
- 页面容器建议不超过 200 行，组件不超过 250 行，hook 不超过 150 行，纯逻辑模块不超过 250 行。
- 不新增运行时依赖；开发期工具依赖需说明理由。

## 完成标准

- 相关单测通过，旧测试不回归。
- `npm run verify` 通过。
- 涉及扩展、清单或发布脚本时，`npm run build:extension` 通过。
- 无新增 ESLint error；既有 warning 不应扩大。
- 涉及数据格式时，同步更新 schema、迁移、备份与公开主页测试。
