# 扉页开发约定

本文件适用于整个仓库。开始修改前先阅读 [前端架构](docs/architecture.md) 与 [小组件规范](docs/widget-spec.md)。

## 常用命令

```bash
npm run dev              # 前端开发服务器
npm test                 # Vitest
npm run build            # 类型检查与生产构建
npm run lint             # ESLint（含模块边界规则）
npm run typecheck:worker # Worker 类型检查
npm run verify           # 依次执行以上四项验证
```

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
- 无新增 ESLint error；既有 warning 不应扩大。
- 涉及数据格式时，同步更新 schema、迁移、备份与公开主页测试。
