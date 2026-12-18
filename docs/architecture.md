# 扉页前端架构

本文约束 `src/` 的目录职责、依赖方向与模块边界。重构和新增功能都以这里为准；小组件的字段、数据迁移和注册方式见 [小组件规范](widget-spec.md)。

## 目录职责

```text
src/
  app/                  组合根：路由、首页与全屏时钟控制
  components/           通用展示组件、图标与 shadcn/ui，不依赖 store
  config/               默认设置、搜索引擎、种子网址、壁纸与主题清单
  features/             业务功能：账户、书签、页头、时钟、公开页、搜索、设置、工具、壁纸
  lib/
    api/                云端、天气、热榜等外部接口客户端
    model/              跨 feature 的领域规则：书签、看板、工具、小组件、壁纸、分享
    storage/            localStorage、备份、schema、媒体存储
    format/             日期与展示格式化
    platform/           runtime、navigation 等平台适配
    ui/                 共享 UI hook（视口懒加载、panel-drag 等）
    utils.ts            无业务依赖的通用函数
  store/
    app-store.tsx       应用状态公开入口，仅 re-export
    app/                Provider、持久化、备份与领域 slices
    account-store.tsx   账户状态公开入口，仅 re-export
    account/            session、sync、conflict、marker、actions
  styles/               tokens/base/surfaces/motion/markdown/scrollbar
  types/                按领域拆分的类型，index.ts 统一导出
  widgets/
    registry.ts         自动扫描 components/*/widget.config.ts 的注册表
    components/<id>/    每个组件固定文件夹：widget.config.ts、body.tsx、可选 settings.tsx
    frame/              仪表盘卡片外壳
    kit/                小组件共享 hook、状态与 board UI
  test/                 Vitest 单元测试
```

## 依赖方向

允许的主要依赖方向为：

```text
app → features → widgets → components → lib → types
                          ↘ store ↗      ↘ config
```

- `app` 负责组合路由与 Provider，可以引用所有下层模块。
- `features` 可以引用 `widgets`、`components`、`store`、`lib`、`config`、`types`；不得引用 `app`。
- `widgets` 可以引用 `components`、`store`、`lib`、`config`、`types`；不得引用 `app`、`features`。
- `components` 只放展示与交互基础件，可以引用 `lib`、`config`、`types`；不得引用 `app`、`features`、`widgets`、`store`。
- `store` 可以引用 `lib`、`config`、`types`；不得引用 `app`、`features`、`widgets`、`components`。
- `lib` 可以引用 `lib`、`config`、`types`；不得引用 `app`、`features`、`widgets`、`components`、`store`。
- `config` 只能引用 `config`、`types`；不得引用上层状态、组件或业务页面。
- `types` 是类型叶子模块，只能引用其他 `types`。

跨 feature 引用必须通过目标 feature 的 `src/features/<name>/index.ts`，例如：

```ts
import { SettingsSheet } from '@/features/settings'
```

禁止 `@/features/settings/components/SettingsSheet` 这类深引用。feature 内部使用相对路径。只有 `@/types`、`@/store/app-store`、`@/store/account-store` 保留统一出口兼容路径。

## 状态归属

- `useApp()` 是应用数据的唯一公开入口，字段与方法签名保持稳定。
- 设置、网址、搜索引擎、看板、工具数据分别由 `store/app/slices/` 管理；持久化在 `store/app/persistence.ts`，备份合并在 `store/app/backup.ts`。
- 账户会话、同步、冲突与 marker 由 `store/account/` 管理；`useAccount()` 字段保持不变。
- 页面局部状态留在 feature 内；可跨组件复用的纯规则下沉到 `lib/model/`。
- 组件不得直接写 `localStorage`；存储读写统一走 `lib/storage/` 或领域数据模块。
- 跨 feature 复用的图标与展示件（如 `LinkIcon`、`EngineIcon`）放在 `components/`；通用 hook 放在 `lib/ui/`，不要由某个业务 feature 私有导出。

## 数据契约

- localStorage key、备份 JSON 结构、`schemaVersion: 1`、路由（`/`、`/tools`、`/u/:slug`）均为兼容契约，未经明确需求不得修改。
- 小组件 ID、默认尺寸、数据版本与迁移逻辑发布后保持稳定。
- 导入逻辑必须兼容旧数据；新增可选字段要在读取处提供默认值，不提升备份格式版本。
- 修改数据契约时，必须同时更新 Zod schema、迁移/归一化逻辑、备份测试与公开主页过滤测试。
- 完整账户快照使用 `applyFullProfile` 替换全部数据域；缺失看板或工具时写入空数据，不得回退读取当前设备数据。
- 书签文件导入只更新 `sites.categories`，不得通过完整快照替换清空看板或工具。
- 备份文件的“合并导入”只补充分类与搜索引擎，保留当前设置、看板与工具；覆盖导入继续兼容缺少工具字段的旧备份。

## 文件职责与大小

以下为软规范，超过时应按职责继续拆分：

| 文件类型 | 建议上限 |
| --- | --- |
| 页面容器 | 200 行 |
| 单个组件 | 250 行 |
| 自定义 hook | 150 行 |
| 纯逻辑模块 | 250 行 |

拆分优先按“页面组合 / 展示组件 / 交互 hook / 纯领域逻辑”分层，不按代码行数机械切割。

## 测试要求

- 业务层测试覆盖纯规则、状态转换、正常路径、边界条件、失败路径和旧数据兼容；账户、同步、备份与公开主页还必须验证数据隔离。
- 产品层测试使用 Testing Library 从用户可见行为出发，覆盖关键流程、错误反馈、键盘操作和只读状态，不直接断言内部实现。
- 工程契约测试覆盖版本来源、测试脚本、测试发现目录、模块边界、小组件目录与提交门禁；契约文件变化必须同步更新测试。
- 纯逻辑模块至少覆盖正常路径、边界条件和旧数据兼容。
- Store 修改要覆盖持久化跳过、备份合并/覆盖、同步分支或冲突判定。
- 新增小组件要覆盖注册表 ID、数据迁移和核心计算。
- 修改公开主页数据时必须验证隐藏数据不会泄露。
- 禁止提交 `.only`、无条件 `.skip`、空断言或删除失败测试来换取通过。
- `.githooks/pre-commit` 在每次本地提交前执行全量 `npm test`；测试失败时提交直接终止。
- 提交前运行：

```bash
npm test
npm run test:e2e
npm run build
npm run lint
npm run typecheck:worker
npm run verify
```

ESLint 的 `boundaries/dependencies` 与 `no-restricted-imports` 是架构约束。新增例外应优先调整模块归属，而不是放宽规则。
