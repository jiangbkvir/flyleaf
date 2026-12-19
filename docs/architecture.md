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
    i18n/               运行时、语言协商、格式化与公共文案
    model/              跨 feature 的领域规则：书签、看板、工具、小组件、壁纸、分享
    storage/            localStorage + IndexedDB 文档、备份、schema 与媒体存储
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
    components/<id>/    每个组件固定文件夹：widget.config.ts、body.tsx、i18n/、可选 settings.tsx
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
- 首屏必需的轻量数据（设置、网址、搜索引擎和轻量 UI 偏好）保留在 `localStorage`，保证主题、搜索框和书签同步渲染。
- 可增长或非首屏必需的数据（看板、工具布局与卡片、必应缓存）通过 `lib/storage/document-store.ts` 存入 IndexedDB，以单文档串行写入和 `BroadcastChannel` 协调同源标签页。
- 旧 `localStorage` 文档在首次读取时自动迁移；只有 IndexedDB 写入成功后才删除旧键。IndexedDB 损坏或不可用时回退旧数据，写入失败时保留 `localStorage` 回退副本。
- IndexedDB 文档使用 `{ schemaVersion, revision, updatedAt, data }` 信封；写入默认按当前修订号做 CAS，跨标签页冲突可传入 `base` 做三方合并，合并成功后修订号递增。同一文档的写入必须串行，不能绕过 `writeDocument()` 直接写对象仓库。
- 清空文档时在同一个事务内提升 `meta:reset-generation` 代际并清空对象仓库；写入在调用时捕获代际，执行时发现代际变化必须返回 `reset`，异步读取结果也要在代际变化后失效。尚未读取过 IndexedDB 的标签页遇到已提升的代际同样不得写入旧状态。
- 写入失败时保留 `localStorage` 回退副本，并为副本记录 `fallback-at` 与 `fallback-generation`。恢复前必须同时比对时间标记和代际；代际不匹配、IndexedDB 已更新或迁移成功后的旧副本要清理，避免旧数据复活或重复迁移。
- `dataReady` 表示异步文档已完成水合。水合完成前不得持久化看板/工具、自动同步账户或执行导入导出，避免空初始值覆盖真实数据；公开主页传入 `initialData` 时直接视为就绪，不读取本机文档。
- 水合结果通过 `HydratedDocuments` 标记同步到持久化快照，不能被误判为用户修改而回写 IndexedDB；水合期间发生的用户修改仍需在就绪后保存。
- 页面触发 `pagehide` 或切换到 `hidden` 时，先同步写入待保存文档的 `localStorage` 回退副本，再尝试最后一次 IndexedDB 保存。跨标签页收到 `documents-reset` 时要取消看板/工具待执行写入并使旧异步结果失效；重置清理失败时恢复旧快照、保持当前状态并提示用户重试。
- 跨 feature 复用的图标与展示件（如 `LinkIcon`、`EngineIcon`）放在 `components/`；通用 hook 放在 `lib/ui/`，不要由某个业务 feature 私有导出。

## 国际化

- 支持 `zh-CN`、`zh-TW`、`en-US`、`ja-JP`。源语言为 `zh-CN`，新安装和未知浏览器语言回退 `en-US`。
- 公共文案按功能拆分在 `src/lib/i18n/messages/<locale>.ts`；每个小组件必须独占 `i18n/{zh-CN,zh-TW,en-US,ja-JP}.ts` 四份语言包，不得把组件文案集中到全局文件。
- 小组件正文、设置和私有子模块必须直接使用 `useWidgetI18n<typeof zhCNMessages>('<id>')`，以 `zh-CN` 作为 key 类型源；共享 `kit` 只接收调用方传入的翻译函数，不得通过 `widgetId` 查包或静默回退公共文案。
- 组件语言包四语 key 必须完全一致，不允许缺失、多余或空文案，插值与复数类别也须一致；组件直连关系和 key 完整性分别由 `widget-registry-contract` 与 `i18n-contract` 测试约束。
- `index.html` 先执行 `public/locale-init.js` 读取语言偏好并设置首屏 `lang`、标题、说明与启动文案，避免 React 加载前闪烁；`src/main.tsx` 随后通过 `I18nProvider` 和 `loadLocaleBundle()` 按需加载核心与小组件语言包。`public/privacy.html` 使用 `privacy-locale.js` 提供同等的静态语言切换。
- 语言偏好写入 `STORAGE_KEYS.locale`，值只能是 `system` 或受支持的语言。没有该键但检测到其他 `flyleaf.*` 数据时，视为旧安装并迁移为 `zh-CN`；新安装保持 `system`。
- `/u/:slug`、`/u/:slug/tools` 与 `/extension-auth` 属于访客或扩展授权路由，始终跟随浏览器语言，不读取也不写入本机语言偏好，避免泄露访客设备设置。
- 持久化数据使用稳定 ID 或稳定值，界面通过“稳定 ID + 显示翻译”解析名称。种子书签、内置搜索引擎、主题、壁纸、默认工具页、天气状况、Cron 字段等领域值不得为了翻译而改写存储内容；只有用户自定义值才原样显示。
- `requestJson()` 自动附加当前 `Accept-Language`。Worker 解析语言标签（兼容 `_`、`-` 与 `q` 权重），在响应中返回 `Content-Language` 与 `Vary: Accept-Language`；CORS 允许并暴露这些头，API 404 也必须保留协商结果。
- 浏览器扩展名称与描述来自 `extension/_locales/<locale>/messages.json`；`manifest.json` 使用 `__MSG_*__` 占位并由构建脚本校验四种语言键一致。
- 主动抛给界面的可展示错误必须使用 `LocalizedError`；API 错误 `ApiError` 继承该类型。界面通过 `localizedErrorMessage(error, fallback)` 读取错误，只透出已本地化的 `LocalizedError`，普通异常与第三方原始 `message` 一律替换为当前语言的兜底文案。内部用于识别 IndexedDB 等基础设施状态的错误文本不属于展示文案，不得直接进入 UI。
- 官方壁纸 SVG 的 `<title>` 使用与 `en-US` 语言包一致的稳定英文名称，由 `scripts/generate-wallpapers.mjs` 生成并由契约测试校验，避免静态资源把中文可访问名称带到国际版。
- 不新增 i18n 运行时依赖。新增文案必须同时补齐四种语言、保持插值与复数键结构一致，并由 `src/test/i18n-contract.test.ts` 校验。

## 数据契约

- localStorage key、旧看板/工具/必应缓存键的迁移兼容、备份 JSON 结构、`schemaVersion: 1`、路由（`/`、`/tools`、`/u/:slug`）均为兼容契约，未经明确需求不得修改。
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
