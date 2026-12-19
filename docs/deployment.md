# Deployment Guide

[English](./deployment.md) | [简体中文](./deployment.zh-CN.md)

Flyleaf runs as a Cloudflare Worker with static assets, D1, and R2. The same release also produces a GitHub Pages static site and a Chrome/Edge extension. Production deployment is governed by the unified GitHub Actions release workflow; a direct Wrangler deployment is only a troubleshooting tool.

For local Vite/Worker startup, local D1 migrations, tests, and build commands, see the [development guide](./development.md). This document focuses on production resources, release automation, and external publishing.

## Production Targets

The table below lists this repository's reference deployment. A fork must replace these addresses with its own domain, repository, and store listing.

| Target | Reference address | Release source |
| --- | --- | --- |
| Cloudflare custom domain | `https://nav.diaomao.icu/` | `发布 Cloudflare` Job |
| Cloudflare Workers domain | `https://flyleaf.jiangbkvir.workers.dev/` | `发布 Cloudflare` Job |
| GitHub Pages | `https://jiangbkvir.github.io/flyleaf/` | `发布 GitHub Pages` Job |
| Chrome Web Store | `https://chromewebstore.google.com/detail/kogojngabjhbfjiabciocdlbgimplaab` | `发布 Chrome 应用商店` Job |
| GitHub Releases | `https://github.com/jiangbkvir/flyleaf/releases/latest` | `发布 GitHub Release` Job |

## Before You Deploy

- A Cloudflare account with permission to create Workers, D1 databases, and R2 buckets.
- A GitHub repository with permission to configure Actions Secrets and GitHub Pages.
- A Chrome Web Store developer account only if automated store publishing is required.
- Node.js dependencies installed from this repository, plus a successful local verification before changes are committed.
- The repository release rules in [AI Coding](../AI_CODING.md), [quality gates](./quality-gates.md), and [main branch protection](./github-main-protection.md).

GitHub Actions uses Node.js 22. The release workflow only deploys from `main`; it does not deploy from `dev` or from the read-only `Frontend CI` workflow.

## Cloudflare Initial Setup

The resource names and bindings in `wrangler.jsonc` are part of the deployment contract:

| Resource | Configuration |
| --- | --- |
| Worker | `flyleaf` |
| Static assets | `./dist`, binding `ASSETS` |
| D1 binding | `DB` |
| D1 database | `flyleaf`, migrations directory `migrations` |
| R2 binding | `MEDIA` |
| R2 bucket | `flyleaf-media` |

`wrangler.jsonc` currently contains the production D1 `database_id` for this repository. A fork must replace it with the ID returned by its own `d1 create` command.

### Sign In to Cloudflare

```bash
npx wrangler login
```

### Create the D1 Database

```bash
npx wrangler d1 create flyleaf
```

Copy the returned `database_id` into the `d1_databases` entry in `wrangler.jsonc`. Keep the binding, database name, and migrations directory aligned with the database scripts in `package.json` and the Cloudflare deployment steps in `.github/workflows/release.yml`.

### Create the R2 Bucket

```bash
npx wrangler r2 bucket create flyleaf-media
```

The R2 bucket stores user-uploaded media and dynamic wallpaper assets. The release workflow syncs wallpaper media with `scripts/sync-wallpapers.mjs --remote --prune-dist` before deploying the Worker.

### Apply Database Migrations

```bash
npm run db:migrate:remote
```

This runs `wrangler d1 migrations apply flyleaf --remote`. All files in `migrations/` must be applied in order. The unified Release repeats this remote migration before every Cloudflare deployment, so initial setup only needs to establish the database and apply the current schema.

## Deploy the Worker

Formal production deployment is performed only by the repository owner from a clean `dev` branch:

```bash
./puss.command
```

The script validates the working tree, upgrades `package.json` and `package-lock.json` for deployable changes, verifies the project, merges `dev` into `main` with `--no-ff`, points `dev` at the release merge, creates the annotated `vX.Y.Z` tag, and atomically pushes `main`, `dev`, and the tag. The version bump is what triggers the unified Release workflow. Documentation-only changes may use `skip`; the script then atomically pushes only `main` and `dev`, creates no tag, and does not trigger a release.

For local troubleshooting only, the current workspace can be built and deployed directly:

```bash
npm run deploy
```

This command runs the production build and `wrangler deploy`. It does not create a version, tag, GitHub Release, GitHub Pages deployment, or Chrome Web Store submission. Do not use it as a substitute for the release workflow.

## Unified GitHub Release

The workflow is `.github/workflows/release.yml`, named `Release · 检查、打包与发布`. It runs on a push to `main` that changes `package.json`, and continues only when the version is strictly greater than the version before the push. A documentation-only merge that leaves `package.json` unchanged does not trigger it; a `package.json` change without a version increase is skipped by the `版本检查` Job.

The release contract is:

| Stage | Job name | Result |
| --- | --- | --- |
| Version check | `版本检查` | Confirms a strict version increase and calculates `vX.Y.Z`. |
| Code check | `代码检查` | Runs the full project verification. |
| Tag gate | `创建或校验发布 Tag` | Ensures the tag points to the current `main` commit before packaging or deployment. |
| Packaging | `打包 Cloudflare 网页`, `打包 GitHub Pages`, `打包浏览器扩展` | Builds all three artifacts independently. |
| Deploy gate | `发布门禁` | Confirms every package succeeded and `main` still uses this release version. |
| Publishing | `发布 Cloudflare`, `发布 GitHub Pages`, `发布 GitHub Release`, `发布 Chrome 应用商店` | Publishes each target from the same release run. |

The workflow uses the concurrency group `flyleaf-main-release` with `cancel-in-progress: false`, so release runs are serialized. A missing or mismatched tag fails closed; an existing tag is reused only when it points to the same commit and is never overwritten.

The `发布 Cloudflare` Job performs these operations in order before `npx wrangler deploy`: remote D1 migrations, R2 wallpaper synchronization, optional Worker extension-ID synchronization, and optional Turnstile secret synchronization. It uses `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; the token is not passed to code-check or packaging Jobs.

## Actions Secrets

Configure repository Secrets under `Settings → Secrets and variables → Actions`.

| Secret | Requirement | Consumer | Purpose |
| --- | --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | Required for Cloudflare deployment | `发布 Cloudflare` | Edit Workers Scripts, D1, and R2; add Workers Routes editing only when using a custom domain or route. |
| `CLOUDFLARE_ACCOUNT_ID` | Required for Cloudflare deployment | `发布 Cloudflare` | Cloudflare account identifier. |
| `CHROME_WEB_STORE_EXTENSION_ID` | Optional; required for extension authorization and store publishing | `发布 Cloudflare`, `发布 Chrome 应用商店` | Store extension ID; also synced to the Worker as `CHROME_EXTENSION_ID`. |
| `CHROME_WEB_STORE_PUBLISHER_ID` | Required as part of the five-secret store set | `发布 Chrome 应用商店` | Chrome Web Store publisher ID. |
| `CHROME_WEB_STORE_CLIENT_ID` | Required as part of the five-secret store set | `发布 Chrome 应用商店` | Google OAuth client ID. |
| `CHROME_WEB_STORE_CLIENT_SECRET` | Required as part of the five-secret store set | `发布 Chrome 应用商店` | Google OAuth client secret. |
| `CHROME_WEB_STORE_REFRESH_TOKEN` | Required as part of the five-secret store set | `发布 Chrome 应用商店` | Refresh token with the `https://www.googleapis.com/auth/chromewebstore` scope. |
| `VITE_TURNSTILE_SITE_KEY` | Optional | `打包 Cloudflare 网页` | Public Turnstile site key embedded at build time. |
| `TURNSTILE_SECRET` | Optional | `发布 Cloudflare` | Server-side Turnstile secret, synced to the Worker. |

The five `CHROME_WEB_STORE_*` secrets must be configured together for store upload and submission. The workflow uses the built-in `GITHUB_TOKEN` for tag and GitHub Release operations; it is not a repository Secret that needs manual creation.

Create the Cloudflare API token from `My Profile → API Tokens → Create Token`. The recommended starting point is the `Edit Cloudflare Workers` template, with explicit `D1: Edit` and R2 edit permissions for this account. Add `Workers Routes: Edit` only when a custom domain or route is configured. Set an expiry date and rotate the token periodically.

## GitHub Pages

The `打包 GitHub Pages` Job builds the same application with `VITE_STATIC_MODE=true` and `VITE_BASE_PATH=/${{ github.event.repository.name }}/`. It copies `dist/index.html` to `dist/404.html`, creates `dist/.nojekyll`, uploads the Pages artifact, and lets `发布 GitHub Pages` deploy it with `actions/deploy-pages@v5`.

Enable Pages in `Settings → Pages` and set Source to `GitHub Actions`. The static site has no Worker, account login, cloud sync, or public profile; settings and browser data remain local. It is published at `https://jiangbkvir.github.io/flyleaf/` for this repository's reference deployment. A fork automatically uses its own repository name through the workflow expression and only needs to use its own Pages URL.

## Turnstile (Optional)

Registration and login work without Turnstile. When enabled, the frontend renders the challenge and the Worker validates the response token.

| Variable | Runtime | Purpose |
| --- | --- | --- |
| `VITE_TURNSTILE_SITE_KEY` | Vite build | Public site key embedded into the frontend. Changing it requires a new build and release. |
| `TURNSTILE_SECRET` | Cloudflare Worker | Server-side validation secret; the release workflow writes it to the Worker before deployment. |

For local development, use `.env.local` for `VITE_TURNSTILE_SITE_KEY` and `.dev.vars` for `TURNSTILE_SECRET`. See the [development guide](./development.md) for startup commands and the example files `.env.example` and `.dev.vars.example`. Never commit `.env.local`, `.dev.vars`, or production credentials.

## Chrome Extension Publishing

Extension packaging and publishing are part of the same unified Release. The `打包浏览器扩展` Job verifies that `dist-extension/manifest.json` matches `package.json`, rejects bundled dynamic-wallpaper videos, and produces `flyleaf-extension-vX.Y.Z.zip` with `manifest.json` at the archive root.

- `发布 GitHub Release` always publishes the extension ZIP for manual Chrome/Edge installation.
- `发布 Chrome 应用商店` uploads and submits the same ZIP only when all five Chrome Web Store Secrets are present. Before uploading, it cancels a submission that is still `PENDING_REVIEW` and waits until the old review is no longer pending, so the latest package supersedes it.
- If store credentials are incomplete, only the store job skips; Cloudflare, GitHub Pages, and GitHub Release continue.
- A store API failure, cancellation failure, or review rejection can fail the release run but does not roll back already completed platform deployments. A failed cancellation stops the upload instead of leaving the old review and the latest package in an inconsistent state. Google controls review and final availability.
- When `CHROME_WEB_STORE_EXTENSION_ID` is configured, the Cloudflare Job synchronizes it to the Worker as `CHROME_EXTENSION_ID`; without it, extension authorization is not configured, but normal website login remains available.

The detailed Chrome Web Store setup and API contract are in [Chrome extension release](./chrome-extension-release.md). The release gates are described in [quality gates](./quality-gates.md), and server-side branch protection is documented in [GitHub main protection](./github-main-protection.md). These deep-dive documents are currently written in Simplified Chinese.

## Application Limits

The Worker enforces these application-level limits; they are not Cloudflare plan quotas.

| Limit | Current value |
| --- | --- |
| Media storage per account | 500MB |
| Single image upload | 10MB |
| Single video upload | 30MB |
| Public profile JSON | 2MB |

## Related Documentation

- [Development guide](./development.md)
- [Quality gates](./quality-gates.md)
- [Chrome extension release](./chrome-extension-release.md)
- [GitHub main protection](./github-main-protection.md)
- [AI coding rules](../AI_CODING.md)
