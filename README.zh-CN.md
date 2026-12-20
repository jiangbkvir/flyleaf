# 扉页 Flyleaf

[English](./README.md) | [简体中文](./README.zh-CN.md)

一个以个人为中心的信息枢纽：大搜索框、日期与农历、常用网址、壁纸、主题和可配置小组件，共同组成每天打开浏览器的第一页。

## 运行截图

![扉页中文首页](docs/assets/readme/home-zh-CN.png)

![扉页中文资讯与工具页](docs/assets/readme/tools-zh-CN.png)

## 在线入口

- **GitHub Pages（纯静态、无需登录）**：https://jiangbkvir.github.io/flyleaf/
- **Cloudflare 自定义域名（含同步与公开主页）**：https://nav.diaomao.icu/
- **Cloudflare Workers 默认域名**：https://flyleaf.jiangbkvir.workers.dev/

GitHub Pages 版把数据保存在当前浏览器，不提供账户同步和公开主页。Cloudflare 版提供登录、跨设备同步、公开主页和云端媒体。

## 核心功能

- **搜索与书签**：一体化搜索框支持 `/` 聚焦、Enter 搜索和直接打开网址；内置 51 个搜索引擎、8 个分类，并自动生成最多 12 个常用网址。
- **首页与仪表盘**：时钟、日期、星期、农历、书签分组、壁纸和主题控制，以及 `/tools` 中按资讯、效率、生活和工具分组的 30 个小组件。
- **个性化**：31 段动态壁纸、官方壁纸、纯色壁纸、本机图片/视频、收藏，以及遮罩、模糊和填充方式调整。
- **可选云端**：数据优先保存在本机；登录仅用于多设备同步和公开 `/u/<slug>` 主页。隐藏的网址、分组、分类、收藏夹和邮箱不会公开。

每个小组件拥有独立配置目录和四份语言包；完整契约见小组件规范与开发指南。

## 浏览器扩展

从 [Chrome 应用商店](https://chromewebstore.google.com/detail/kogojngabjhbfjiabciocdlbgimplaab) 安装，或从 [GitHub Releases](https://github.com/jiangbkvir/flyleaf/releases/latest) 下载 `flyleaf-extension-v<版本>.zip` 手动加载。

扩展会接管新标签页，并使用独立的浏览器存储；登录后仍可同步账户数据。

## 快速开始

仅使用本地功能：

```bash
npm install
npm run dev
```

打开 `http://localhost:5173`。

需要使用账户、同步和分享功能时，先启动 Worker 与本地数据库：

```bash
npm run build
npm run db:migrate:local
npm run dev:worker
```

然后在另一个终端运行 `npm run dev`。Vite 会把 `/api` 代理到 `http://127.0.0.1:8787`；未启动 Worker 时，本地功能仍可正常使用。

## 文档

详细手册已拆分为四组双语文档：

- **[使用指南](docs/usage.zh-CN.md)**：在线版本、扩展安装、完整功能、壁纸素材与首版限制。
- **[部署指南](docs/deployment.zh-CN.md)**：Cloudflare D1/R2、数据库迁移、`npm run deploy`、GitHub Actions、GitHub Pages 与 Turnstile。
- **[数据与安全](docs/data-and-security.zh-CN.md)**：浏览器本地存储、同步冲突、公开主页过滤、备份与安全模型。
- **[开发指南](docs/development.zh-CN.md)**：本地运行、命令、目录结构、小组件与 i18n 规范、分支保护和发布流程。

## 技术栈

- Vite 6 + React 19 + TypeScript
- Tailwind CSS v4
- shadcn/ui 风格组件 + Radix UI + Lucide React
- Cloudflare Workers Static Assets + Hono
- Cloudflare D1（用户、Session、主页快照、媒体索引）+ R2（自定义媒体）
- Zod + idb-keyval

## 现有中文深度文档

以下深度文档目前仅提供中文版本：

- [前端架构](docs/architecture.md)：模块边界、状态归属与文件结构。
- [小组件规范](docs/widget-spec.md)：组件注册、数据迁移、网络缓存与测试要求。
- [开发质量门禁](docs/quality-gates.md)：CI Job、资源预算、安全响应头与本地复现。
- [AI Coding 规范](AI_CODING.md) 与 [AGENTS.md](AGENTS.md)：编码、验证与发布约束。
- [GitHub 主分支保护](docs/github-main-protection.md) 与 [Chrome 扩展自动发布](docs/chrome-extension-release.md)：仓库保护与发布配置。
