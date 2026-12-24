# 扉页 AI Coding 规范

本文件约束 AI 编码助手在本仓库中的分支、提交、验证和发布行为。开始任务前还必须阅读 [AGENTS.md](AGENTS.md)、[前端架构](docs/architecture.md) 与 [小组件规范](docs/widget-spec.md)。

## 分支与提交

1. 所有开发都在长期 `dev` 分支完成；开始前执行 `git switch dev`，并确认没有未处理的其他任务改动。
2. 所有提交标题必须使用中文 Conventional Commits，格式为 `<type>(<scope>)!: 中文描述`。`type` 只能是 `feat`、`fix`、`docs`、`style`、`refactor`、`perf`、`test`、`build`、`ci`、`chore`、`revert`；`scope` 可省略，冒号后必须有一个空格，中文描述必须以汉字开头。
3. 推荐提交示例：`feat(settings): 重新设计关于模块`、`fix: 修复移动端搜索框布局`、`chore(release): 发布 v3.1.0`。禁止 `feat: add about links`、`update: 更新模块`、`修复模块` 等英文、未知类型或缺少规范前缀的标题。
4. `commit-msg` hook 会调用 `scripts/commit-message.mjs` 校验标题；正文和页脚可选，需要编写时同样使用中文说明，代码、命令、URL、版本号等技术内容可保留英文。
5. AI 可以在 `dev` 分支创建提交，并且只允许将 `dev` 快进推送到 `origin/dev`；不得直接修改或推送 `main`、主动把 `dev` 合并到 `main`、推送其他分支或 Tag、创建 Release、提交 Chrome 应用商店，或运行 `./puss.command`。
6. 所有正式发布只能由仓库所有者检查 `dev` 改动后手动运行 `./puss.command` 触发；合并 `dev → main`、版本升级、创建发布 Tag 与推送 `main` 都由该脚本完成。版本升级由脚本交互完成，AI 不手工修改 `package.json` 版本，也不在业务提交中夹带版本升级。
7. 不得使用 `--no-verify`、删除 hooks、修改 `core.hooksPath` 或伪造 `PUSS_COMMAND_ALLOW_*`、`PUSS_COMMAND_VERIFIED_TREE` 环境变量来绕过门禁。普通推送门禁只放行 `origin/dev`；发布门禁只由 `./puss.command` 授权。
8. `pre-commit` 会为普通本地提交执行全量 `npm test`。`puss.command` 完成一次发布前完整验证后，只有代码树哈希与已验证结果完全一致的内部版本提交和 `main` 合并提交可以复用该结果；哈希不一致时仍会拒绝提交。任何失败都必须修复根因；不得提交 `.only`、无条件 `.skip`、空断言或删除失败测试。

## 开发前检查

- 确认当前分支为 `dev`，工作树状态符合任务范围。
- 首次克隆时执行 `npm run hooks:install` 启用提交信息、分支与推送 `.githooks`；不得修改或绕过 `core.hooksPath`。
- 阅读与改动相关的架构、组件和数据契约文档。
- 只在仓库内保留本任务需要的改动，不撤销或覆盖他人的未提交工作。
- 不自行创建覆盖用户改动的提交；如需保留历史边界，先明确哪些文件属于当前任务。

## 功能与测试

- 新增业务功能、用户交互、外部接口、数据转换或可配置能力时，必须在同一任务、同一提交中新增对应单元测试；只提交功能实现而没有对应测试的改动视为未完成。
- 新功能测试至少覆盖正常路径、关键边界和失败路径；涉及持久化、同步、权限或发布流程时，还必须覆盖状态转换和失败关闭行为。
- 产品交互无法只靠纯函数验证时，除组件单测外还应补充 `npm run test:e2e`；外部接口必须 mock，不能依赖真实服务可用性。
- 普通提交前全量 `npm test` 与正式发布前 `npm run verify` 都是硬性前置条件。发布脚本只对自己创建且代码树完全一致的内部提交复用本次完整验证，不减少发布前实际执行的验证范围。新增功能缺少对应测试，或任一测试失败时，不得提交、合并到 `main` 或执行发布。

## 质量要求

- 保持 `app → features → widgets → components → lib → types` 的依赖方向；跨 feature 只通过 `@/features/<name>` 公共入口引用。
- 纯逻辑下沉到领域模块并补单测；新增功能必须附对应单测，修复缺陷时优先补可复现的回归测试。
- 每个功能至少从三层验证：业务规则覆盖正常、边界和失败路径；产品交互覆盖用户可见流程；工程契约覆盖版本、目录、注册表和提交门禁。
- 涉及 Store、账户同步、备份、公开主页或安全边界时，同时覆盖状态转换与数据隔离，不能只验证组件渲染。
- 不新增运行时依赖，除非需求明确要求并说明理由；新增开发依赖也需说明用途。
- 不修改路由、localStorage key、备份格式、`schemaVersion: 1` 或公开主页协议，除非任务明确要求并同步迁移、schema、备份与安全测试。
- 外部接口组件必须使用 `WidgetRefreshButton`；刷新时保留已有内容，只显示旋转状态。
- 保持现有视觉与交互，除非任务明确要求调整。页面容器建议不超过 200 行，组件不超过 250 行，hook 不超过 150 行，纯逻辑模块不超过 250 行。
- 不提交 `dist/`、`dist-extension/`、密钥、真实账户数据、日志或无关生成文件。

## 验证要求

提交前至少执行与改动相关的测试，并完成以下完整门禁：

```bash
npm test
npm run verify
npm run build:extension
```

`npm test` 必须全量通过且不能依赖 `.only` 缩小范围。`verify` 会再次运行单测、构建、Lint 与 Worker 类型检查。涉及数据格式时同时检查 schema、迁移、备份合并与公开主页过滤测试；涉及可见交互时运行 `npm run test:e2e`。文档改动至少运行 `git diff --check`，并确认新增命令、路径和链接真实存在。无法执行的验证必须在结果中明确说明原因，不能声称已通过。

`Frontend CI` 只在面向 `main` 的 PR 或手动触发时执行独立质量门禁，并在 Actions 中分别展示“代码检查”“网页构建”“扩展构建”“资源预算与冒烟”“浏览器端到端”Job。`dev` 推送不触发 Actions；发布脚本原子推送 `main` 与 `dev` 时，只由 `main` 上符合版本条件的提交触发一次统一 Release。浏览器交互、静态资源或响应头改动还应执行 `npm run test:e2e` 与 `npm run smoke`；预算和命令说明见[质量门禁](docs/quality-gates.md)。CI 不读取发布凭据，也不触发正式部署。

## 发布规则

- `package.json` 的 `version` 是唯一版本源；网站与扩展构建都从它读取固定版本。
- 版本门禁首次启用时，仓库基线统一提升到 `3.0.0`，以确保高于 Chrome 应用商店此前按运行编号生成的 `2.x` 版本；后续版本仍由 `./puss.command` 自动递增。
- `dev` 上的业务改动应先由 AI 或开发者提交。`puss.command` 发现脏工作树会直接退出，不会代提交。
- 运行 `./puss.command` 时，代码改动必须交互升级 `patch`、`minor`、`major` 或自定义 `X.Y.Z`；纯文档改动可以选择不升版本。
- 发布脚本先执行一次 `npm run verify` 和扩展构建，再将已验证的代码树哈希传给自己创建的版本提交与 `main` 合并提交；两次内部提交不再重复运行全量单测。该复用只接受完全一致的 Git 树，不一致会停止发布。
- 版本提升时，脚本在完整验证后以 `--no-ff` 合并 `dev → main`，按本次 `dev` 提交自动生成包含版本号和主要更新摘要的中文合并标题及完整变更清单，先把本地 `dev` 指向该合并提交，再创建 `vX.Y.Z` 注释 Tag，并使用 `git push --atomic` 同时推送 `main`、`dev` 与 Tag；纯文档选择 `skip` 时生成不带版本号的文档合并说明，原子推送 `main` 与 `dev`，不创建 Tag。
- `main` 推送后，GitHub Actions 的统一 Release 流程按“版本检查 → 代码检查 → 创建或校验 Tag → 打包 Cloudflare / GitHub Pages / 扩展 → 发布门禁 → 发布 Cloudflare / GitHub Pages / GitHub Release / Chrome 应用商店”执行。所有打包和部署都依赖 Tag Job 成功；三个平台全部打包成功后，发布门禁还会确认 `main` 未前进到更高版本，才会启动部署。
- 版本未变化时不得重复发布。同名 Tag 已存在但指向其他提交、Tag 与当前 `main` 不一致或 Release 状态冲突时必须失败，不能覆盖 Tag、Release 或手动降低版本号。
- 统一 Release 使用同一并发组串行执行，避免不同版本同时上传或发布。Chrome 商店审核失败会让该 Release run 标记失败，但不会回滚已经完成的网站发布。

## 失败与冲突处理

- 验证失败：修复根因后重新运行门禁；不要删除失败测试或放宽架构规则来绕过。
- `dev` 落后于 `origin/main`：在 `dev` 上整理历史或合并 `origin/main`，解决冲突并完成验证后再运行发布脚本。
- 版本冲突：只在 `dev` 修正版本，确保新版本严格高于当前 `main` 与 Chrome 商店已发布版本。
- 合并或推送失败：检查脚本输出的本地恢复结果和 `git status`，确认远程状态后再决定是否重试。
- 远端拒绝了 `main` 更新：不要尝试强推或绕过分支保护。确认本次操作是否确实应由管理员通过 `./puss.command` 执行，并检查[GitHub 主分支保护](docs/github-main-protection.md)。
- 发现既有问题但不属于当前任务时，记录并告知用户，不顺带修复无关代码。

## 完成汇报

汇报应包含：改了什么、关键文件位置、执行过哪些验证、是否仍有风险或未完成项。AI 只在任务明确要求时推送 `origin/dev`，不得推送 `main`、创建 Tag/Release、运行发布脚本或提交 Chrome 应用商店。
