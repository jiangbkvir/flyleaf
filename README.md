# Flyleaf

[English](./README.md) | [简体中文](./README.zh-CN.md)

A personal information hub that combines a large search box, date and lunar calendar, frequently used sites, wallpapers, themes, and configurable widgets into the first page you open in the browser.

## Screenshots

![Flyleaf English homepage](docs/assets/readme/home-en-US.png)

![Flyleaf English tools page](docs/assets/readme/tools-en-US.png)

## Live Sites

<a id="使用方式"></a>
<a id="在线页面"></a>
- **GitHub Pages (static, no sign-in):** https://jiangbkvir.github.io/flyleaf/
- **Cloudflare custom domain (sync and public homepage):** https://nav.diaomao.icu/
- **Cloudflare Workers default domain:** https://flyleaf.jiangbkvir.workers.dev/

The GitHub Pages build stores data in the current browser and provides no account sync or public homepage. The Cloudflare build adds sign-in, cross-device sync, public homepages, and cloud media.

## Core Features

<a id="功能"></a>
- **Search and bookmarks:** one search box with `/` focus, Enter-to-search, direct URL opening, 51 built-in engines across 8 categories, and up to 12 frequent links.
- **Homepage dashboard:** clock, date, weekday, lunar calendar, bookmark groups, wallpaper and theme controls, plus `/tools` with 30 widgets grouped as News, Productivity, Life, and Tools.
- **Personalization:** 31 dynamic wallpapers, official and solid-color wallpapers, local image/video wallpapers, favorites, and adjustable overlays, blur, and fill.
- **Optional cloud:** local-first storage; sign in only for multi-device sync and a public `/u/<slug>` homepage. Hidden sites, groups, categories, favorites, and email are excluded from public output.

<a id="扩展小组件"></a>
Each widget has its own discoverable configuration folder and four language packs. See the widget spec and development guide for the exact contract.

## Browser Extension

<a id="浏览器扩展chrome-edge-chromium"></a>
<a id="从-chrome-应用商店安装"></a>
<a id="手动加载打包的扩展"></a>
Install from the [Chrome Web Store](https://chromewebstore.google.com/detail/kogojngabjhbfjiabciocdlbgimplaab), or download `flyleaf-extension-v<version>.zip` from [GitHub Releases](https://github.com/jiangbkvir/flyleaf/releases/latest) for manual loading.

The extension replaces the new-tab page and keeps its own browser storage. Account sync remains available after sign-in.

## Quick Start

<a id="本地运行"></a>
For local-only features:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

For account, sync, and sharing features, start the Worker and local database first:

```bash
npm run build
npm run db:migrate:local
npm run dev:worker
```

Then run `npm run dev` in another terminal. Vite proxies `/api` to `http://127.0.0.1:8787`; local features still work when the Worker is not running.

## Documentation

The detailed manuals are split into four bilingual guides:

<a id="壁纸与素材"></a>
<a id="首版限制"></a>
- **[Usage guide](docs/usage.md):** live versions, extension installation, full feature notes, wallpaper sources, and first-release limitations.

<a id="cloudflare-初始化"></a>
<a id="1-创建-d1"></a>
<a id="2-创建-r2"></a>
<a id="3-执行数据库迁移"></a>
<a id="4-本地登录-cloudflare"></a>
<a id="5-部署"></a>
<a id="github-actions-自动部署"></a>
<a id="github-pages-静态版"></a>
<a id="turnstile可选"></a>
- **[Deployment guide](docs/deployment.md):** Cloudflare D1/R2 setup, migrations, `npm run deploy`, GitHub Actions, GitHub Pages, and Turnstile.

<a id="数据与同步规则"></a>
<a id="未登录"></a>
<a id="登录后"></a>
<a id="公开主页"></a>
<a id="备份与恢复"></a>
<a id="安全说明"></a>
- **[Data and security](docs/data-and-security.md):** browser-local storage, sync conflicts, public homepage filtering, backups, and security model.

<a id="开发与发布流程"></a>
<a id="可用命令"></a>
<a id="目录结构"></a>
- **[Development guide](docs/development.md):** local setup, commands, directory layout, widget and i18n contracts, branch protection, and release workflow.

## Tech Stack

<a id="技术栈"></a>
- Vite 6 + React 19 + TypeScript
- Tailwind CSS v4
- shadcn/ui-style components + Radix UI + Lucide React
- Cloudflare Workers Static Assets + Hono
- Cloudflare D1 (users, sessions, homepage snapshots, media index) + R2 (custom media)
- Zod + idb-keyval

## Existing Deep-Dive Docs

These deeper documents are currently available in Chinese only:

- [Architecture](docs/architecture.md): module boundaries, state ownership, and file structure.
- [Widget spec](docs/widget-spec.md): widget registration, data migration, network caching, and tests.
- [Quality gates](docs/quality-gates.md): CI jobs, resource budgets, security headers, and local reproduction.
- [AI Coding rules](AI_CODING.md) and [AGENTS.md](AGENTS.md): coding, validation, and release constraints.
- [Main branch protection](docs/github-main-protection.md) and [Chrome extension release](docs/chrome-extension-release.md): repository protection and release setup.
