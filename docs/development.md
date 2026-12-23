# Flyleaf Development Guide

[English](./development.md) | [简体中文](./development.zh-CN.md)

This guide covers local startup, repository commands, module layout, widget and i18n contracts, branch rules, release flow, and CI gates. Production setup is intentionally kept out of this file: use the [deployment guide](./deployment.md) for Cloudflare, D1/R2, Secrets, GitHub Pages, and extension publishing. Storage, sync, backup, and security behavior are described in [Data and Security](./data-and-security.md).

The architecture, widget, quality-gate, branch-protection, Chrome-extension, and AI deep-dive documents are currently written in Simplified Chinese; the deployment and data guides are bilingual.

## Local Development

Use Node.js 22 to match `Frontend CI`. Install dependencies once and start the local frontend:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

### Frontend with Worker

Account, synchronization, and sharing require the Worker API. Build the static assets first because `wrangler.jsonc` serves `./dist`, then apply the local D1 schema and start Wrangler:

```bash
npm run build
npm run db:migrate:local
npm run dev:worker
```

In a second terminal, start Vite:

```bash
npm run dev
```

Vite proxies `/api` to `http://127.0.0.1:8787`. Local-only features still work when the Worker is not running.

### Optional Turnstile

Turnstile is optional for login and registration. Local configuration uses these variables:

| File | Variable | Purpose |
| --- | --- | --- |
| `.env.local` | `VITE_TURNSTILE_SITE_KEY` | Public site key embedded in the Vite frontend |
| `.dev.vars` | `TURNSTILE_SECRET` | Worker-side validation secret |

Start from `.env.example` and `.dev.vars.example`. Do not commit `.env.local`, `.dev.vars`, or real credentials. Production secret handling is documented in the [deployment guide](./deployment.md).

## Available Commands

The table lists every script in `package.json`. `prebuild` and `prebuild:extension` are lifecycle hooks; the other entries are the normal command surface.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite frontend on `http://localhost:5173`. |
| `npm run dev:worker` | Start the Wrangler Worker on port `8787`. |
| `npm run hooks:install` | Install the repository Git hooks. |
| `npm run version:check` | Validate version metadata and the single version source. |
| `npm run prebuild` | Lifecycle hook that runs `version:check` before the web build. |
| `npm run build` | Type-check the project and produce the production bundle in `dist/`. |
| `npm run prebuild:extension` | Lifecycle hook that runs `version:check` before the extension build. |
| `npm run build:extension` | Build and verify the MV3 extension in `dist-extension/`. |
| `npm run lint` | Run ESLint, including module-boundary rules. |
| `npm run verify` | Run `version:check`, `test`, `build`, `lint`, and `typecheck:worker` in order. |
| `npm run preview` | Serve the production build with Vite preview. |
| `npm run preview:headers` | Start the static preview server that applies `_headers` behavior. |
| `npm run smoke` | Check the built production assets and response headers. |
| `npm run test` | Run Vitest once. |
| `npm run test:e2e` | Run Playwright tests; Playwright starts the app on port `4173`. |
| `npm run test:watch` | Run Vitest in watch mode. |
| `npm run budget:check` | Check the entry JavaScript and CSS bundle budgets. |
| `npm run wallpapers` | Regenerate the official wallpaper SVG assets. |
| `npm run db:migrate:local` | Apply D1 migrations to the local database. |
| `npm run db:migrate:remote` | Apply D1 migrations to the remote database. |
| `npm run deploy` | Run the production build and `wrangler deploy`; local troubleshooting only. |
| `npm run typecheck:worker` | Type-check the Worker with `tsconfig.worker.json`. |

Use `npm ci` for a clean, lockfile-driven install in CI-like environments. The manual release entry point and its `--help` output are covered in [Release Workflow](#release-workflow).

## Repository Layout

The main workspace paths are:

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

- `src/app/` is the composition root for routes, providers, and the homepage shell.
- `src/features/` owns user-facing business flows; cross-feature imports go through `src/features/<name>/index.ts`.
- `src/widgets/` contains the automatic widget registry, widget-local language packs, the card frame, and shared kit code.
- `src/lib/` contains shared API, i18n, model, storage, formatting, platform, and UI helpers. `src/store/` owns application and account state.
- `worker/` is the Hono/Cloudflare Worker entry point, and `migrations/` contains the ordered D1 schema migrations.
- `extension/` is the MV3 extension source, including its localized manifests; `public/` contains static files copied into the web build.
- `.github/workflows/ci.yml` and `.github/workflows/release.yml` are the CI and unified Release contracts. `.githooks/` provides the local commit and push gates.

Keep the dependency direction `app → features → widgets → components → lib → types`; lower layers must not import upper layers. `components` must not depend on the store, and `lib` must not depend on `store`, `features`, `widgets`, or `components`. Use `src/lib/storage/` or a domain data module for persistence; do not write `localStorage` directly from a widget.

## Widget and i18n Contract

### Fixed Folder

Every widget owns a fixed folder whose name is exactly its `id`:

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

- `widget.config.ts` is required and default-exports `defineWidget({...})`. `registry.ts` discovers `components/*/widget.config.ts`; do not add a manual registry entry, restore `defs/`, or create a menu or route entry for each widget.
- `body.tsx` is required and default-exports the card body. Load it with `lazy(() => import('./body'))` from the config; `settings.tsx` is optional.
- The folder name must equal the kebab-case widget `id`. The id is stable after release and is used for storage, defaults, and translation lookup.
- `widget.config.ts` declares stable metadata and data behavior, not hard-coded title or description text. `meta.title` and `meta.description` belong in the widget language packs.

### Translation Rules

- Every widget must own all four language packs: `i18n/zh-CN.ts`, `i18n/zh-TW.ts`, `i18n/en-US.ts`, and `i18n/ja-JP.ts`. Do not reuse another widget's pack or move widget text into a shared language file.
- `zh-CN.ts` is the source language and the TypeScript key source. The body, settings, and widget-private modules must call:

```tsx
import { useWidgetI18n } from '@/lib/i18n'
import type zhCNMessages from './i18n/zh-CN'

function WidgetBody() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('<widget-id>')
  return <span>{t('meta.title')}</span>
}
```

- The four packs must have exactly the same keys, interpolation names, plural categories, `meta.title`, and `meta.description`. Missing, extra, or empty user-facing strings are contract failures.
- Shared `src/widgets/kit/` code receives a `MessageTranslator` from the widget entry point. It must not receive a `widgetId` and look up a pack itself, and it must not use `useWidgetText` or another silent fallback to public messages.
- The app supports `zh-CN`, `zh-TW`, `en-US`, and `ja-JP`; the source language is `zh-CN`, and an unknown browser language falls back to `en-US`.
- Keep persistent or domain values stable and translate only their display through a stable-ID lookup. Do not translate stored IDs, URLs, user input, or API fields.
- Literal `t('...')` keys are type-checked from `zh-CN.ts`. `src/test/i18n-contract.test.ts` checks four-language key parity, and `src/test/widget-registry-contract.test.ts` checks that each widget is wired to its own typed pack.
- Widgets that call an external API must expose a visible `WidgetRefreshButton`. While refreshing, keep existing content visible and show only the rotating/loading state; do not replace content with a skeleton.
- A new widget only needs its folder plus tests. Run `npm test` and the relevant build/lint checks before committing.

## Branch and Commit Rules

- Do all day-to-day development and local commits on `dev`. Run `npm run hooks:install` after cloning so the repository hooks are active.
- AI may only fast-forward push `dev` to `origin/dev`. Do not modify or push `main`, merge `dev` into `main`, push another branch or Tag, create a Release, or publish to the Chrome Web Store.
- Commit titles must use Chinese Conventional Commits: `<type>(<scope>)!: 中文描述`. The scope is optional; the description must begin with a Chinese character. Allowed types are `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, and `revert`.

```text
feat(settings): 重新设计关于模块
fix: 修复移动端搜索框布局
chore(release): 发布 v3.1.0
```

- `pre-commit` rejects commits outside `dev` except for the release script's controlled `main` merge, and runs the full `npm test` for normal local commits. After a complete release verification, the release script's internal version commit and `main` merge commit may reuse that result only when their Git tree hashes match exactly. `commit-msg` delegates validation to `scripts/commit-message.mjs`.
- `pre-push` normally allows only a fast-forward update from the current `dev` to `origin/dev`. Release pushes are restricted to the atomic `main`, `dev`, and Tag update authorized by `./puss.command`; do not set `PUSS_COMMAND_ALLOW_*` or `PUSS_COMMAND_VERIFIED_TREE` manually.
- Never use `--no-verify`, delete hooks, change `core.hooksPath`, or fake a release environment to bypass a gate.
- `package.json`'s `version` is the single version source. The release script updates `package.json` and `package-lock.json`; do not hand-edit a release version or lower it.

## Release Workflow

Only the repository owner may run the formal release after reviewing `dev`. `./puss.command --help` documents the interactive and non-interactive options; AI must not run `./puss.command` or any deployment command.

The formal flow is:

1. Start from a clean `dev` branch with all intended changes committed and the local hooks passing.
2. Choose `patch`, `minor`, `major`, or an exact `X.Y.Z` version. Documentation-only changes may choose `skip`.
3. The script validates the working tree, synchronizes `package.json` and `package-lock.json`, and runs the complete `npm run verify` plus extension build before merging.
4. After verification, it creates the `chore(release): 发布 vX.Y.Z` version commit, merges `dev` into `main` with `--no-ff`, points local `dev` at that merge commit, and creates the annotated `vX.Y.Z` Tag. The version and merge commits reuse verification only for the exact same Git tree and fail closed when the tree differs.
5. A version release is pushed atomically as `main`, `dev`, and `vX.Y.Z`. A `skip` release updates only `main` and `dev`, creates no Tag, and does not trigger a deploy.
6. The unified Release workflow runs only for a `main` push that changes `package.json` and has a strictly higher version than the previous `main` version. Its order is: version check, code check, Tag creation or verification, separate packaging, the publish gate, then Cloudflare, GitHub Pages, GitHub Release, and Chrome Web Store publishing.

An existing Tag that points to a different commit fails closed and is never overwritten. The release Tag is an annotated `vX.Y.Z` Tag, and the Release workflow serializes runs with the `flyleaf-main-release` concurrency group. Do not create a Tag or Release manually.

For local troubleshooting only, `npm run deploy` performs a production build and `wrangler deploy`. It does not create a version, Tag, GitHub Release, Pages deployment, or store submission. Use the [deployment guide](./deployment.md) for the complete Cloudflare, Pages, Secrets, and extension contract.

## CI and Quality Gates

`Frontend CI` is defined in `.github/workflows/ci.yml` and runs only for a pull request targeting `main` or `workflow_dispatch`. Pushes to `dev`, including the `dev` update in a release push, do not trigger it. It is read-only and does not deploy or read production secrets.

| Job | What it runs |
| --- | --- |
| `代码检查` | `npm ci`, `npm run version:check`, `npm test`, `npm run lint`, and `npm run typecheck:worker` |
| `网页构建` | `npm run build` and uploads `dist` |
| `扩展构建` | `npm run build:extension` and uploads `dist-extension` |
| `资源预算与冒烟` | Downloads the web build, then runs `npm run budget:check` and `npm run smoke` |
| `浏览器端到端` | Installs Playwright Chromium and runs `npm run test:e2e` |

The release workflow uses the separate checks and deployment jobs described in the [deployment guide](./deployment.md). `npm run verify` is the local equivalent of the main code gate and runs `version:check → test → build → lint → typecheck:worker`.

Run the local gates according to the change:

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

Playwright starts the local app on port `4173`; `npm run smoke` binds the preview check to `127.0.0.1:4174`. The entry budget is `480 KiB` gzip or `380 KiB` brotli for each JavaScript entry and `24 KiB` gzip or `20 KiB` brotli for each CSS entry. CI also verifies the static build's response headers and production assets.

Tests are organized in three layers:

| Layer | Typical locations | Merge expectation |
| --- | --- | --- |
| Business rules | `src/test/*-model`, store/feature tests, `worker/*.test.ts` | Full suite passes |
| Product interaction | Testing Library tests and `e2e/` | Unit suite passes; visible interaction changes add E2E coverage |
| Engineering contracts | `src/test/quality-gates.test.ts`, `src/test/i18n-contract.test.ts`, `src/test/widget-registry-contract.test.ts`, `scripts/*.test.mjs` | Contract tests pass |

Do not commit `.only`, unconditional `.skip`, empty assertions, or deleted failing tests. Fix the root cause instead of bypassing hooks, architecture rules, or published contracts. The detailed gate and security-header contracts are in the [quality gates document](./quality-gates.md).

## Related Documentation

The architecture, widget, quality-gate, branch-protection, Chrome-extension, and AI deep-dive documents are currently written in Simplified Chinese. The deployment and data guides are bilingual.

- [Deployment guide](./deployment.md): Cloudflare resources, D1/R2, Secrets, GitHub Pages, and the unified Release.
- [Data and Security](./data-and-security.md): local storage, sync, public pages, backups, and the security model.
- [Architecture](./architecture.md): module boundaries, state ownership, and file responsibilities.
- [Widget spec](./widget-spec.md): widget registration, data migration, network caching, layout, and tests.
- [Quality gates](./quality-gates.md): CI jobs, resource budgets, smoke checks, and local reproduction.
- [Chrome extension release](./chrome-extension-release.md): Chrome Web Store setup and publishing.
- [Main branch protection](./github-main-protection.md): repository protection and release permissions.
- [AI coding rules](../AI_CODING.md) and [AGENTS.md](../AGENTS.md): coding, validation, and release constraints.
