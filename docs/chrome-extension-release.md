# 浏览器扩展自动发布

扩展发布已并入统一的 `.github/workflows/release.yml`。当 `main` 上的 `package.json` 发生变化且版本号严格高于推送前版本时，同一个 Release run 会完成版本检查、代码检查、创建或校验 `vX.Y.Z` Tag、打包 Cloudflare / GitHub Pages / 扩展，并分别发布 Cloudflare、GitHub Pages、GitHub Release 与 Chrome 应用商店。扩展的打包、GitHub Release 和商店提审在 Actions 中是独立 Job，便于分别定位失败环节。

版本号直接读取 `package.json` 中固定的 `X.Y.Z`，由 `./puss.command` 统一升级并同步到 `package-lock.json`；扩展构建只把该版本写入 `dist-extension/manifest.json`，不会修改仓库中的 `extension/manifest.json` 或 Cloudflare/GitHub Pages 的 `dist/` 产物。

日常改动在 `dev` 完成并本地提交；只有仓库所有者运行 `./puss.command`，通过验证、合并 `dev → main`、创建发布 Tag 并原子推送后，才会触发发布。纯文档合并可选择不升级版本，此时不创建 Tag，也不会触发 Release。

## 四语商店资料与截图

商店名称、简短说明和详细说明的源文件位于 `store/listing.json`，当前覆盖简体中文、繁体中文、英语和日语。名称和简短说明会随扩展包的本地化清单进入商店，商店后台中这两个字段是只读的；后台可修改的是“说明”和图片。四种语言的首页截图由同一份资料生成：

```bash
npm run store:validate
npm run build
npm run store:screenshots
npm run store:sync
npm run store:sync -- --apply
```

- `store:validate` 校验四种语言字段、字符上限、扩展 ID、商店地址和所有截图的 PNG 尺寸。
- `store:screenshots` 在已构建的 `dist/` 上启动本地静态预览，再按语言写入各自的默认导航截图；中文使用中文站点，英语和日语使用全球常用站点。全部截图固定为 `1280x800`。
- `store:sync` 默认只读试运行，只比较说明并列出计划上传的截图。显式加 `--apply` 才会在 Chrome 应用商店后台填写“说明”并上传“以当地语言显示的屏幕截图”，不会删除“全球通用的屏幕截图”。
- 首次运行 `store:sync` 会打开独立的 `.cache/cws-dashboard/` Chrome 配置目录。若未登录，请在弹出的 Chrome 窗口完成 Google 登录；脚本不读取、不保存也不提交 Google 凭据。
- 脚本最多保存草稿，绝不会点击“提请审核”。Google 的审核状态和审核时长不受本仓库控制，最终提交必须由有发布权限的账号人工确认。
- Chrome Web Store Publish API 只支持上传扩展包、提交审核和查询状态，不能修改商店名称、说明或截图；因此资料同步只能在本地登录开发者后台完成，不放入 CI，也不在 Actions 中保存 Google 登录态。
- 失败时会输出当前页面地址、标题并保存 `store/.sync-error.png`，该文件和本地登录配置目录均已加入 `.gitignore`。

## 首次配置

1. 在 [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/) 创建开发者账号和扩展条目，完成商店名称、说明、截图、隐私声明与权限用途。首次创建条目和填写商店资料需要人工完成。
   1. 打开条目的“隐私权”页，逐项填写单一用途说明、每个已声明权限的理由、数据收集类型和三项数据使用声明，并填写隐私权政策网址。即使 `bookmarks` 只在 `optional_permissions` 中声明，也必须为它填写理由。
   2. 点击“保存草稿”，确认页面提示“已成功保存内容”且“提请审核”按钮可用。发布 API 不能修改这些字段；如果漏填，`:publish` 会返回 `INVALID_ITEM_METADATA`，与旧版本是否仍在审核无关。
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

统一 Release 只在调用 Google OAuth 和 Chrome Web Store API 的“发布 Chrome 应用商店”Job 中注入商店凭据；发布 GitHub Release 的 Job 使用最小化的 `contents: write` 临时 `GITHUB_TOKEN`。如果缺少任意一个商店 Secret，该 Job 会清楚提示并跳过商店上传与提审，但仍会完成扩展构建与 GitHub Release；Cloudflare 和 GitHub Pages 由同一 run 的其他独立 Job 处理，不会因商店凭据缺失而被跳过。

## Cloudflare 授权配置

扩展登录使用 Worker 的短时授权码和 PKCE。扩展 ID 必须和 Chrome Web Store 条目的 ID 完全一致；Worker 只接受这个 ID 对应的 `chrome-extension://` 来源。统一 Release 的“发布 Cloudflare”Job 会把 `CHROME_WEB_STORE_EXTENSION_ID` 同步为 Worker 的 `CHROME_EXTENSION_ID`。也可以直接运行 `npx wrangler secret put CHROME_EXTENSION_ID` 配置 Worker。

“发布 Cloudflare”Job 会在部署 Worker 前运行 `wrangler d1 migrations apply flyleaf --remote`，因此 `migrations/0002_extension_auth_codes.sql` 会自动创建授权码表。首次启用扩展授权时，先在商店创建条目并固定扩展 ID，再设置 GitHub Secret 并通过 `./puss.command` 提升版本、发布一次。未配置扩展 ID 时，网站现有 Cookie 登录仍可使用，扩展授权端点会返回 `extension_not_configured`。

## 发布行为

- 发布统一由 `dev → ./puss.command → main` 触发。版本检查 Job 使用 `scripts/release.mjs should-deploy` 比较 `package.json` 与推送前提交的版本；只有版本严格提升才继续打包和发布。维护者需确保新版本高于 Chrome Web Store 中已发布的版本。
- `./puss.command` 会以 `--no-ff` 合并 `dev`，在 `dev` 创建 `chore(release): 发布 vX.Y.Z` 版本提交，并根据 `main..dev` 的实际提交自动生成带版本号与主要更新摘要的中文合并标题及完整清单；随后把本地 `dev` 指向 `main` 合并提交，再创建 `vX.Y.Z` 注释 Tag，并使用 `git push --atomic` 同时推送 `main`、`dev` 与 Tag。纯文档选择 `skip` 时使用不带版本号的文档合并说明，原子推送 `main` 与 `dev`，不创建 Tag。脚本不允许跳过可部署改动的版本升级，也不允许绕过 hooks。
- 版本检查通过后，统一 Release 先执行代码检查，再由“创建或校验 Tag”Job 确保 `vX.Y.Z` 指向当前 `main` 提交；该 Job 成功后才会开始任何打包和部署。Tag 已存在且指向同一提交时复用；指向其他提交时失败关闭，禁止覆盖。
- 版本号使用 `package.json` 的固定值，不根据运行编号、日期或重试次数动态生成。扩展打包 Job 会校验 manifest 版本、排除动态壁纸视频，并生成 `flyleaf-extension-vX.Y.Z.zip`；GitHub Release Job 上传同一 ZIP，供 Chrome / Edge Chromium 手动加载验证。
- 统一 Release 使用同一并发组串行执行，避免多个版本同时打包、部署或上传商店。Chrome Web Store 审核拒绝或 API/凭据错误会使“发布 Chrome 应用商店”Job 失败，但不会回滚同一 run 中已经完成的 Cloudflare、GitHub Pages 或 GitHub Release 发布。
- 每次上传新包前都会调用 `fetchStatus` 检查商店提交状态。如果旧提交仍为 `PENDING_REVIEW`，工作流先调用 `cancelSubmission` 撤销旧审核，并轮询状态直到它不再是待审核，再上传本次最新 ZIP 并调用 `publish` 提审。撤销接口非 2xx、状态查询失败或撤销后仍停留在待审核时，Job 会失败关闭，不会把“旧审核仍在进行”误报为最新包已提交；已上架版本在撤销和重新审核期间保持可用。
- 未配置商店凭据时，GitHub Release 仍会创建并包含扩展 ZIP；商店上传与提审会明确标记为跳过。配置完整凭据后，GitHub Release 与 Chrome 应用商店上传会共享同一份扩展 ZIP，并作为两个独立 Job 执行。
- API 提交审核不代表立即上架。审核时间、审核是否通过及通过后的可见时间由 Google 决定；扩展不会绕过商店审核。

工作流调用的 Publishing API v2 请求格式如下：

- 使用 `POST https://oauth2.googleapis.com/token` 和 `application/x-www-form-urlencoded` 的 refresh token grant 换取短期 access token；refresh token 需包含 `https://www.googleapis.com/auth/chromewebstore` 范围。
- 上传前使用 `GET https://chromewebstore.googleapis.com/v2/publishers/{publisherId}/items/{extensionId}:fetchStatus` 检查 `submittedItemRevisionStatus.state`。
- 当状态为 `PENDING_REVIEW` 时，使用 `POST https://chromewebstore.googleapis.com/v2/publishers/{publisherId}/items/{extensionId}:cancelSubmission` 撤销旧提交，并继续轮询 `fetchStatus` 直到状态退出 `PENDING_REVIEW`。
- 使用 `POST https://chromewebstore.googleapis.com/upload/v2/publishers/{publisherId}/items/{extensionId}:upload`，以 `application/zip` 请求体上传扩展 ZIP。
- 如果上传返回 `IN_PROGRESS`，工作流会轮询 `.../items/{extensionId}:fetchStatus`，确认 `SUCCEEDED` 后才继续。
- 使用 `POST https://chromewebstore.googleapis.com/v2/publishers/{publisherId}/items/{extensionId}:publish`，请求 JSON 为 `{"publishType":"DEFAULT_PUBLISH"}` 提交审核。
- v2 路径、上传状态和枚举值以 [Chrome Web Store API v2 Discovery 文档](https://chromewebstore.googleapis.com/$discovery/rest?version=v2) 为准。旧的 [Publish API 使用说明](https://developer.chrome.com/docs/webstore/using-api)页面仍展示 v1.1 示例，不能用它替换这里的 v2 请求路径。

## 商店政策

发布资料和扩展行为应遵循 [Chrome Web Store Developer Program Policies](https://developer.chrome.com/docs/webstore/program-policies/)：说明扩展的单一用途、申请权限的必要性、收集和同步的数据用途，并提供可访问的隐私政策。扩展包只包含可审查的本地代码；远端服务仅用于数据/API 与媒体内容，不加载或执行远端脚本。每次增加权限或改变数据用途时，应同步更新商店披露内容并重新提交审核。

扩展的自定义 60s API 使用可选主机权限。虽然 manifest 声明了 HTTPS 域名匹配范围，扩展只会在用户配置 API 地址并点击“授权域名”后申请该地址对应的单个 origin，不会预先请求所有网站访问权。

扩展的书签导入同样使用可选权限。`extension/manifest.json` 只在 `optional_permissions` 中声明 `bookmarks`，不会在安装时强制收集；用户点击“一键导入浏览器书签”后才由该手势直接调用 `chrome.permissions.request()`，并在获权后读取书签树、展示可勾选的合并预览。扩展不读取浏览历史、打开的标签页或 Cookie；拒绝权限、取消预览或未勾选的内容不会写入或上传。发布校验脚本会断言 `bookmarks` 存在且仅存在于 `optional_permissions`，隐私政策和商店说明也必须同步描述该权限用途与撤销方式。

API 参考：[使用 Chrome Web Store Publish API](https://developer.chrome.com/docs/webstore/using-api)。
