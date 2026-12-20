# 扉页小组件规范

扉页的工具页由一组内置小组件组成。每个小组件必须放在自己的固定文件夹中，构建时由 `src/widgets/registry.ts` 自动扫描 `components/*/widget.config.ts`，不需要修改注册表、路由或菜单。

## 固定目录结构

```text
src/widgets/components/<id>/
  widget.config.ts   必需，默认导出 defineWidget({...})
  body.tsx           必需，默认导出卡片正文组件
  settings.tsx       可选，默认导出组件设置
  i18n/              必需，包含 zh-CN、zh-TW、en-US、ja-JP 四份语言包
  ...                仅属于该组件的私有实现
```

规则：

- 文件夹名必须严格等于组件 `id`，注册器会在构建时校验。
- 一个 `widget.config.ts` 只能默认导出一个组件，不再支持 `widgets` 数组。
- 正文必须使用 `lazy(() => import('./body'))` 按需加载；设置文件可直接导入。
- 每个小组件必须独立维护 `i18n/zh-CN.ts`、`i18n/zh-TW.ts`、`i18n/en-US.ts`、`i18n/ja-JP.ts`。`zh-CN.ts` 是组件翻译函数 `t()` 的类型源；`meta.title` 与 `meta.description` 必填，四份语言包的 key、插值和复数类别必须完全一致。
- 四语 key 不允许缺失、多余或空文案。新增、改名或删除 key 时，四份组件语言包必须在同一提交内同步修改，并由契约测试阻塞不合规变更。
- `widget.config.ts` 只声明稳定 ID、图标、分类、排序与数据契约，不得硬编码 `title` 或 `description`；界面文案统一从组件语言包读取。
- 共用 hook、状态和列表正文放在 `src/widgets/kit/`，不要复制到每个组件目录。
- 共用 `kit` 只能接收组件传入的 `MessageTranslator`，不得接收 `widgetId` 后自行查包，也不得使用 `useWidgetText` 等静默回退公共包的路径。
- 新增组件只需要创建目录并补测试，不要修改 `registry.ts`。

新增组件步骤：

1. 新建 `src/widgets/components/<id>/`。
2. 创建 `widget.config.ts`，默认导出 `defineWidget(...)`。
3. 创建 `body.tsx`，默认导出正文组件。
4. 创建 `i18n/` 下的四份语言包，并让正文、设置与无障碍名称都使用当前语言。
5. 需要设置时创建 `settings.tsx`，默认导出设置组件。
6. 补充测试，运行 `npm test`、`npm run build`、`npm run lint`。

## 目录

```text
src/widgets/
  types.ts              定义与分类类型
  define-widget.ts      defineWidget 辅助函数
  registry.ts           自动扫描、排序、查找与数据规范化
  components/<id>/      每个组件一个固定文件夹
  frame/                DashboardCard 卡片外壳
  kit/                  共享 hook、状态与基础正文
```

## 最小示例

`src/widgets/components/demo/widget.config.ts`

```tsx
import { lazy } from 'react'
import { Sparkles } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'demo',
  icon: Sparkles,
  category: 'tools',
  order: 300,
  size: { w: 4, h: 3 },
  maxRows: 4,
  Body,
})
```

`src/widgets/components/demo/i18n/zh-CN.ts`

```ts
export default {
  meta: {
    title: '示例组件',
    description: '一句话说明这个组件做什么',
  },
  placeholder: '试试输入',
} as const
```

`zh-TW.ts`、`en-US.ts` 与 `ja-JP.ts` 默认导出同样结构；其他语言不得回退为中文占位。

`src/widgets/components/demo/body.tsx`

```tsx
import { useWidgetI18n } from '@/lib/i18n'
import { useWidgetCard } from '@/widgets/kit/card-context'
import type zhCNMessages from './i18n/zh-CN'

interface DemoData {
  text: string
}

const DEFAULTS: DemoData = { text: '' }

export default function DemoBody() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('demo')
  const { data, update } = useWidgetCard(DEFAULTS)
  return (
    <input
      value={data.text}
      onChange={(event) => update({ text: event.target.value })}
      placeholder={t('placeholder')}
    />
  )
}
```

## 定义字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | 是 | 全局唯一，小写短横线命名；同时作为默认布局、旧数据识别与语言包键，发布后不要修改 |
| `icon` | 是 | Lucide 图标组件，直接传组件本身，不要传 JSX |
| `category` | 否 | `news`、`productivity`、`life`、`tools`、`other`，默认归入 `other`；显示名称由公共语言包翻译 |
| `order` | 否 | 排序值，越小越靠前；新增组件建议使用 300 之后的数值 |
| `autoAdd` | 否 | 新建页面时是否自动放入，默认 `false`；热榜类组件应保持 `false` |
| `size` | 是 | 默认网格尺寸 `{ w, h }`，12 列布局 |
| `maxRows` | 是 | 卡片最大高度，必须不小于 `size.h` |
| `fillHeight` | 否 | 列表、长文本等需要跟随可用高度伸展时设为 `true` |
| `fullscreenPresentation` | 否 | `card`（默认）或 `immersive`；沉浸式全屏会隐藏卡片标题栏并铺满视口 |
| `version` | 否 | 数据版本，默认 `1`；结构变化时递增 |
| `createData` | 否 | 数据无效时的默认值工厂 |
| `dataSchema` | 否 | Zod schema，挂载前校验并裁剪数据 |
| `migrate` | 否 | `(data, fromVersion) => data`，旧版本数据迁移 |
| `Body` | 是 | 从 `./body` 默认导出的卡片正文组件，不接收 props |
| `Settings` | 否 | 从 `./settings` 默认导出的设置组件，提供后卡片菜单显示“组件设置” |

## 国际化

- 小组件不得硬编码任何用户可见文案，包括标题、说明、加载/错误/空状态、按钮、提示、占位符、无障碍名称与 `document.title`。
- 正文、设置与组件私有子模块统一使用 `useWidgetI18n<typeof zhCNMessages>('<id>')`。它返回当前语言的小组件 `t`、`locale` 与日期/数字格式化方法；`t()` 的 key 由组件自己的语言包推导，不得省略类型参数。
- 每个组件必须直接绑定自己的语言包。即使正文复用了 `src/widgets/kit/` 中的共享实现，也应先在组件入口调用 `useWidgetI18n`，再把翻译函数传给共享实现；共享实现不得再通过 `widgetId` 查语言包。
- 组件主动抛出的可展示错误使用 `LocalizedError(t(...))`；捕获未知异常时使用 `localizedErrorMessage(error, t('对应兜底文案'))`，不得把第三方 API 或浏览器原始 `error.message` 直接展示给用户。
- `meta.title` 是卡片标题与新增菜单名称，`meta.description` 是新增菜单提示；注册表通过组件 ID 读取对应语言包，不读取 `widget.config.ts` 中的硬编码文字。
- 不翻译持久化值、用户输入、URL、API 原始字段或领域稳定值。需要本地化显示时，保留稳定值并增加显示翻译，例如 `pageLabel()`、`wallpaperItemTitle()` 与 `engineDisplayName()`。
- 动态拼接日期、数字、星期与相对时间时优先使用 `locale` 配合 `Intl`，不要用中文模板拼英文。
- 语言包 key 必须四语完全一致，不允许缺失、多余或空文案；占位符名称必须一致；英文等语言的复数规则使用 `Intl.PluralRules` 可识别的 `one`/`other` 等键。
- 直接调用 `t('字面量 key')` 时由 TypeScript 校验 key 是否存在；`src/test/i18n-contract.test.ts` 校验四语包结构，`src/test/widget-registry-contract.test.ts` 校验每个组件直连自己的类型化语言包并禁止 `useWidgetText` 静默回退。

## 数据读写

- 正文通过 `useWidgetCard(defaults)` 读取自己的实例数据。返回值包括 `data`（已合并默认值）、`stored`（仅已保存字段）与 `update(patch)`。
- 同一类型的多个实例共享定义，但数据按实例 ID 独立保存。
- 修改结构时递增 `version` 并实现 `migrate`；同时用 `dataSchema` 兜底非法数据。
- 不要在组件中直接写 `localStorage`。实例数据由 `update()` 写入工具数据，随备份与账户同步。
- 组合卡片切换子项时，卡片外壳会用 `resetKey` 重置错误边界。

```tsx
export default defineWidget({
  id: 'demo',
  icon: Sparkles,
  size: { w: 4, h: 3 },
  maxRows: 4,
  version: 2,
  createData: () => ({ text: '' }),
  dataSchema: z.object({ text: z.string() }),
  migrate: (data, fromVersion) =>
    fromVersion < 2 ? { text: String(data.text ?? '') } : data,
  Body: DemoBody,
})
```

## 网络与缓存

- 优先使用 `useWidgetResource`，它会按 `key` 去重并发请求、在内存中缓存，并在页面隐藏时暂停轮询。
- 缓存 `key` 必须包含所有影响结果的参数，例如 API 地址、城市或榜单路径。
- 长周期数据（热榜、资讯）建议 `ttlMs` 为 30 分钟；实时数据再调低。
- 请求失败要展示可重试状态，不要让异常冒泡到整页。
- 所有请求外部接口的组件都必须提供可见的刷新按钮，统一使用 `src/widgets/kit/refresh-button.tsx` 的 `WidgetRefreshButton`，并写明无障碍 `label`。
- 刷新必须绕过缓存并触发真实请求；已有内容时只显示按钮旋转状态，不得清空当前内容或回退到骨架屏。
- 初始加载与无数据错误可以展示骨架或错误态，但错误态仍要保留刷新/重试入口。
- 不要新增运行时依赖或写入密钥；外部接口地址应来自现有设置或固定常量。
- 无需密钥的公共图片接口（如 QQ 头像）可以直接构造 `<img>` 地址，不必经过 `fetch`。

```tsx
const { data, error, loading, refreshing, refresh } = useWidgetResource({
  key: `demo:${city}`,
  fetcher: () => fetchDemo(city),
  ttlMs: 30 * 60 * 1000,
})

return (
  <div className="flex h-full min-h-0 flex-col">
    <div className="flex shrink-0 justify-end">
      <WidgetRefreshButton
        onRefresh={refresh}
        loading={loading || refreshing}
        label={t('actions.refresh')}
      />
    </div>
    <div className="min-h-0 flex-1">{/* 正文 */}</div>
  </div>
)
```

## 布局与响应式

- 使用 `useCardViewport()` 获取卡片正文的 `width` 与 `height`，用 `src/widgets/kit/fit.ts` 中的函数计算可见条数。
- 默认内容是固定表单或短文本时保持 `fillHeight` 为空；列表、时间轴、备忘录等设为 `true`。
- 小高度下减少内边距、行数与说明文字，避免出现横向滚动或内容溢出。
- 加载、错误、空状态优先使用 `src/widgets/kit/states.tsx` 中的 `WidgetLoading`、`WidgetError`、`WidgetEmpty`。
- 图标统一使用 Lucide，卡片内常规尺寸为 `size-3.5` 或 `size-4`，描边宽度 `1.9`。

## 全屏展示

- 使用 `useWidgetFullscreen()` 读取 `isFullscreen`、`presentation`、`enterFullscreen()` 与 `exitFullscreen()`。
- `fullscreenPresentation: 'immersive'` 用于时钟、地图等需要独立舞台的组件；组件正文必须铺满可用高度，并自行提供可见的全屏控制与退出入口。
- 沉浸式全屏的明暗状态必须由组件实例数据保存，不能修改应用级主题。退出全屏后卡片仍需保持原应用明暗。
- 全屏控制条应避开安全区，移动端隐藏非必要文字并保留可访问名称。

## 动效与交互

- 图标按钮统一复用 `src/components/motion/MotionIconControl.tsx`：通过 `icon` 属性传入需要动画的图标，文字、状态点和计数保持静止。
- 面板进入、退出和内容切换优先复用 `src/styles/motion.css` 中的现有动画，不重复定义近似的关键帧。
- 新增动效必须遵循系统“减少动态效果”设置，关闭后不得保留依赖位移、缩放或旋转才能理解的交互反馈。
- 不要对 `react-grid-layout` 的拖拽根节点、时钟走秒文本、动态壁纸视频或批量书签容器增加持续动画。
- 同一元素不要同时由 CSS `transform` 和 Motion 写入变换；需要由 Motion 控制时，先移除对应的 CSS 过渡。

## 组件设置

`Settings` 与正文使用同一个 `WidgetCardProvider`，因此可以直接调用 `useWidgetCard(defaults)` 修改当前实例：

```tsx
import { useWidgetI18n } from '@/lib/i18n'
import type zhCNMessages from './i18n/zh-CN'

function DemoSettings() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('demo')
  const { data, update } = useWidgetCard(DEFAULTS)
  return (
    <Switch
      aria-label={t('settings.enabled')}
      checked={data.enabled}
      onCheckedChange={(enabled) => update({ enabled })}
    />
  )
}
```

设置组件只负责表单，不要自行弹窗或写全局设置。

- 卡片菜单中的“组件设置”始终打开设置弹窗。
- 正文需要设置快捷入口时，使用 `useWidgetActions().openInlineSettings()` 在卡片底部展开同一设置组件；没有行内入口机制的环境会保留 `openSettings()` 作为回退。
- 底部设置面板由卡片外壳限制高度并独立滚动，设置组件不需要自行处理容器高度。

## 测试

新增组件至少覆盖：

- 定义能通过注册表校验（唯一 id、标题、尺寸）。
- 定义必须满足运行时契约：id 为 kebab-case，尺寸与 `maxRows` 为有限正整数，分类、版本、图标与正文合法。
- 四份语言包均存在，`meta`、键、插值与复数类别一致，且不存在空文案。
- 数据版本迁移与非法数据回退。
- 核心排序、计算或解析函数。

```bash
npm test
npm run build
npm run lint
npm run typecheck:worker
```

## 禁止事项

- 不要修改 `src/widgets/registry.ts` 来手工登记组件。
- 不要恢复 `src/widgets/defs/`，不要用一个文件导出多个组件。
- 不要让组件文件夹名与 `id` 不一致；不要省略 `widget.config.ts` 或 `body.tsx`。
- 不要把 `body` 改成静态导入；契约测试要求配置文件使用 `lazy(() => import('./body'))`。
- 不要修改 localStorage key、备份格式版本、路由或公开主页协议。
- 不要在组件内直接请求 R2 之外的私有服务或写入 API 密钥。
- 不要默认 `autoAdd`，只有明确属于常用面板的组件才设为 `true`。
- 不要引入新的 UI 框架；沿用现有 shadcn/ui 风格组件与 Tailwind 变量。
