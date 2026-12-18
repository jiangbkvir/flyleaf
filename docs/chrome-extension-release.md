# Chrome 扩展自动发布

`.github/workflows/chrome-extension-release.yml` 在 `main` 上的 `package.json` 发生变化且版本号严格高于推送前版本时运行。版本号直接读取 `package.json` 中固定的 `X.Y.Z`，由 `./puss.command` 统一升级并同步到 `package-lock.json`；扩展构建只把该版本写入 `dist-extension/manifest.json`，不会修改仓库中的 `extension/manifest.json` 或 Cloudflare/GitHub Pages 的 `dist/` 产物。

日常改动在 `dev` 完成并本地提交；只有仓库所有者运行 `./puss.command`，通过验证、合并 `dev → main` 并推送后，才会触发发布。纯文档合并可选择不升级版本，此时不会触发本工作流。

## 首次配置

1. 在 [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/) 创建开发者账号和扩展条目，完成商店名称、说明、截图、隐私声明与权限用途。首次创建条目和填写商店资料需要人工完成。
2. 保持新建条目的扩展 ID 与后续发布使用的 ID 一致，并记录该条目 ID 与发布者 ID。
3. 在 Google Cloud 配置 Chrome Web Store Publishing API OAuth 客户端并取得 refresh token。授权范围必须包含 `https://www.googleapis.com/auth/chromewebstore`，签发 token 的 Google 账号必须拥有该商店条目的发布权限。不要把 OAuth 凭据或 refresh token 写入仓库。
4. 在 GitHub 仓库 `Settings → Secrets and variables → Actions` 新增以下 Repository Secrets：

| Secret | 用途 |
| --- | --- |
| `CHROME_WEB_STORE_EXTENSION_ID` | Chrome Web Store 条目对应的扩展 ID；Cloudflare Worker 部署也会使用此值校验扩展来源 |
| `CHROME_WEB_STORE_PUBLISHER_ID` | Chrome Web Store 发布者 ID（Publishing API v2 路径必需） |
| `CHROME_WEB_STORE_CLIENT_ID` | Google OAuth 客户端 ID |
| `CHROME_WEB_STORE_CLIENT_SECRET` | Google OAuth 客户端 Secret |
| `CHROME_WEB_STORE_REFRESH_TOKEN` | 用于 CI 换取短期 access token 的 refresh token |

发布工作流只在调用 Google OAuth 和 Chrome Web Store API 的步骤中注入商店凭据。仓库检出关闭 Git 凭据持久化；查询最新运行使用 `actions: read`，发布 GitHub Release 使用 `contents: write` 的临时 `GITHUB_TOKEN`。如果缺少任意一个商店 Secret，工作流会清楚提示并跳过商店上传与提审，但仍会验证、构建扩展并发布 GitHub Release；该发布工作流独立于网站部署工作流，不会阻止 Cloudflare 或 GitHub Pages 部署。

## Cloudflare 授权配置

扩展登录使用 Worker 的短时授权码和 PKCE。扩展 ID 必须和 Chrome Web Store 条目的 ID 完全一致；Worker 只接受这个 ID 对应的 `chrome-extension://` 来源。Cloudflare 部署工作流会把 `CHROME_WEB_STORE_EXTENSION_ID` 同步为 Worker 的 `CHROME_EXTENSION_ID`。也可以直接运行 `npx wrangler secret put CHROME_EXTENSION_ID` 配置 Worker。

Cloudflare 部署工作流会在部署 Worker 前运行 `wrangler d1 migrations apply flyleaf --remote`，因此 `migrations/0002_extension_auth_codes.sql` 会自动创建授权码表。首次启用扩展授权时，先在商店创建条目并固定扩展 ID，再设置 GitHub Secret 并通过 `./puss.command` 提升版本、发布一次。未配置扩展 ID 时，网站现有 Cookie 登录仍可使用，扩展授权端点会返回 `extension_not_configured`。

## 发布行为

- 发布统一由 `dev → ./puss.command → main` 触发。preflight 使用 `scripts/release.mjs should-deploy` 比较 `package.json` 与推送前提交的版本；只有版本严格提升才构建并发布，版本未变化时跳过。维护者需确保新版本高于 Chrome Web Store 中已发布的版本。
- `./puss.command` 会以 `--no-ff` 合并 `dev`、推送 `main`，并在 `dev` 创建 `chore(release): 发布 vX.Y.Z` 版本提交，合并提交同样使用中文；日常工作仍是 `dev` 的普通提交。脚本不允许跳过可部署改动的版本升级，也不允许绕过 hooks。
- 发布前会通过 GitHub Actions REST API 查询该工作流在 `main` 上最新的运行 ID。旧运行重跑时会跳过 GitHub Release、商店上传与提审；如果新运行在上传后、提审前启动，旧运行会再次查询并跳过提审。查询失败时工作流会失败关闭，不继续发布。
- 版本号使用 `package.json` 的固定值，不再根据运行编号、日期或重试次数动态生成。工作流会创建 `vX.Y.Z` 标签与 GitHub Release，并上传 `flyleaf-extension-vX.Y.Z.zip` 供 Chrome / Edge Chromium 手动加载验证。若同名标签或 Release 指向其他提交，工作流会失败，拒绝覆盖。
- 工作流使用并发组串行执行；更早的运行不能覆盖较新运行。Chrome Web Store 审核拒绝或 API/凭据错误会使该发布工作流失败，但不会更改网站发布工作流。
- 未配置商店凭据时，GitHub Release 仍会创建并包含扩展 ZIP；商店上传与提审会明确标记为跳过。配置完整凭据后，同一次版本发布会在 GitHub Release 之后上传 ZIP 并提交审核。
- API 提交审核不代表立即上架。审核时间、审核是否通过及通过后的可见时间由 Google 决定；扩展不会绕过商店审核。

工作流调用的 Publishing API v2 请求格式如下：

- 使用 `POST https://oauth2.googleapis.com/token` 和 `application/x-www-form-urlencoded` 的 refresh token grant 换取短期 access token；refresh token 需包含 `https://www.googleapis.com/auth/chromewebstore` 范围。
- 使用 `POST https://chromewebstore.googleapis.com/upload/v2/publishers/{publisherId}/items/{extensionId}:upload`，以 `application/zip` 请求体上传扩展 ZIP。
- 如果上传返回 `IN_PROGRESS`，工作流会轮询 `.../items/{extensionId}:fetchStatus`，确认 `SUCCEEDED` 后才继续。
- 使用 `POST https://chromewebstore.googleapis.com/v2/publishers/{publisherId}/items/{extensionId}:publish`，请求 JSON 为 `{"publishType":"DEFAULT_PUBLISH"}` 提交审核。
- v2 路径、上传状态和枚举值以 [Chrome Web Store API v2 Discovery 文档](https://chromewebstore.googleapis.com/$discovery/rest?version=v2) 为准。旧的 [Publish API 使用说明](https://developer.chrome.com/docs/webstore/using-api)页面仍展示 v1.1 示例，不能用它替换这里的 v2 请求路径。

## 商店政策

发布资料和扩展行为应遵循 [Chrome Web Store Developer Program Policies](https://developer.chrome.com/docs/webstore/program-policies/)：说明扩展的单一用途、申请权限的必要性、收集和同步的数据用途，并提供可访问的隐私政策。扩展包只包含可审查的本地代码；远端服务仅用于数据/API 与媒体内容，不加载或执行远端脚本。每次增加权限或改变数据用途时，应同步更新商店披露内容并重新提交审核。

扩展的自定义 60s API 使用可选主机权限。虽然 manifest 声明了 HTTPS 域名匹配范围，扩展只会在用户配置 API 地址并点击“授权域名”后申请该地址对应的单个 origin，不会预先请求所有网站访问权。

API 参考：[使用 Chrome Web Store Publish API](https://developer.chrome.com/docs/webstore/using-api)。
