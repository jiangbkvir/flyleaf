# 数据与安全

[English](./data-and-security.md) | [简体中文](./data-and-security.zh-CN.md)

扉页以本地优先为核心。本文说明数据保存在哪里、账户同步与冲突如何处理、公开主页会暴露哪些内容、备份如何工作，以及当前的安全边界。部署与 Cloudflare 配置见[部署指南](./deployment.zh-CN.md)（[English](./deployment.md)）；本地开发与仓库约定见[开发指南](./development.zh-CN.md)（[English](./development.md)）。

## 存储模型

### 纯本地使用

未登录时，所有用户数据只保存在当前浏览器。首屏需要的轻量数据同步读取 `localStorage`；体积较大或可延后加载的数据异步读取 IndexedDB。

| 数据 | 位置 |
| --- | --- |
| 设置、布局、当前壁纸 | `localStorage` · `flyleaf.v1.settings` |
| 分类、分组、网址 | `localStorage` · `flyleaf.v1.sites` |
| 搜索引擎与排序 | `localStorage` · `flyleaf.v1.engines` |
| 备忘录、待办 | `IndexedDB` · `flyleaf-documents/documents` · `board` |
| 工具页布局与卡片配置 | `IndexedDB` · `flyleaf-documents/documents` · `tools` |
| 必应壁纸缓存 | `IndexedDB` · `flyleaf-documents/documents` · `bing` |
| 看板面板位置与待办视图偏好 | `localStorage` · `flyleaf.v1.panel`、`flyleaf.v1.todos-view` |
| 本机上传的图片/视频壁纸 | `IndexedDB` · `flyleaf-media/files` |
| 动态壁纸视频缓存 | `IndexedDB` · `flyleaf-wallpaper-cache/videos` |

浏览器存储按当前来源隔离。在线站点、GitHub Pages 静态版和浏览器扩展不会自动共享各自的本地数据。静态版只把数据保存在浏览器中，不会向 `/api` 发起账户、同步或公开主页请求。清除站点数据会删除上表记录，因此切换设备或清理浏览器存储前应先导出备份。

### 迁移与恢复

- 旧版本存放在 `localStorage` 的看板、工具与必应缓存会在首次读取时迁移；只有对应的 IndexedDB 写入成功后才会删除旧键。
- IndexedDB 文档使用 `{ schemaVersion: 1, revision, updatedAt, data }` 信封。同一文档的写入按顺序执行；跨标签页并发写入会校验修订号，并按字段合并可合并的数据。
- IndexedDB 不可用或内容损坏时，扉页会回退到旧的本地数据。写入失败会保留带时间与代际标记的本地回退副本，页面进入隐藏状态时会先刷新待保存文档。
- 看板和工具数据完成异步水合前，不会写回本地，也不会自动同步到账户，避免空初始状态覆盖真实数据。跨标签页重置会提升代际并取消待执行的防抖写入；清理失败时保留现有数据并提示用户重试。

## 登录后的同步与配额

- 本机仍优先读写。修改后约 900ms 防抖，通过 `/api/me/profile` 同步到 D1。
- 自定义媒体优先从本机 `flyleaf-media/files` 读取；本机缺失时回退到 `/api/media/:id`。
- 同一账户多设备并发修改时，使用主页版本号检测冲突。旧版本不会静默覆盖；用户必须在本机数据与当前云端版本之间选择。首次登录且云端已有数据，或云端版本更新时，也会要求完成同样的选择。
- 每个账户媒体总配额为 `500MB`；单张图片上限 `10MB`，单个视频上限 `30MB`。
- `/api/me/profile` 接受的主页 JSON 上限为 `2MB`。
- 云端主页保存在 D1，自定义媒体对象保存在 R2。创建资源、执行迁移以及配置可选人机验证的步骤见[部署指南](./deployment.zh-CN.md)。

## 公开主页

- 只有主动开启分享并设置 slug 后，主页才会公开。页面路由为 `/u/<slug>` 与 `/u/<slug>/tools`。
- 公开接口为 `/api/public/:slug`，实时读取 D1 中的当前记录，不使用静态快照。
- 隐藏的分类、分组、网址、收藏夹与账户邮箱不会返回给访问者。工具卡片配置也不会进入公开数据。
- 关闭分享后，公开路由会立即返回 `404`。
- 自定义壁纸通过 `/api/media/:id` 读取。只有主页处于公开状态时，服务端才允许匿名访问；所有者仍可通过已认证会话读取自己的私有媒体。

## 备份与 Chrome 导入

### 备份与恢复

- 导出会下载 `flyleaf-backup-YYYYMMDD.zip`。压缩包使用 `schemaVersion: 1`，包含设置、搜索引擎、网址、备忘录与待办，以及工具页和卡片配置。旧版 JSON 备份仍可导入。
- 导入支持覆盖与合并。覆盖可能删除当前分类；合并会保留当前设置和看板数据，并补充缺失的分类、搜索引擎与兼容的工具数据。
- 本机上传的图片和视频体积较大，不会写入备份。换设备恢复后需要重新选择这些文件。
- 「恢复默认设置与数据」会清除本地应用记录并刷新页面，不会删除云端数据，也不会删除本机已上传的媒体文件。

### Chrome 书签

- 支持导入 Chrome 导出的 Netscape 书签 HTML。
- 顶层文件夹会转换为分类；多级子文件夹会以 `父 / 子` 形式转换为分组。同名分类自动合并，重复网址会跳过。
- 导入只更新 `sites.categories`，不会覆盖主题、搜索引擎或布局。非 HTTP(S) URL 与不支持的浏览器内部链接会被忽略。

## 安全模型

- 密码使用 PBKDF2、随机盐与 10 万次（100,000）迭代生成哈希，不保存明文。10 万次是当前 Cloudflare Workers WebCrypto 的上限。
- Session 保存在 D1。浏览器只保存随机 Token Cookie `flyleaf_session`，并启用 `HttpOnly`、`SameSite=Lax`；HTTPS 下同时启用 `Secure`。
- 登录与注册接口按 IP 限流。Turnstile 为可选项，配置后才会启用人机验证。
- 会修改状态的 API 会校验同源 `Origin`。浏览器扩展只接受白名单中的扩展来源，并在写入时使用 Bearer Session。
- 公开主页与公开媒体均在服务端检查权限；无权访问的数据返回 `404`，避免泄露记录是否存在。
- 扉页不提供端到端加密。D1 中的主页数据和 R2 中的媒体对运行该部署的 Cloudflare 账户可读；敏感数据应部署在自己信任的环境中。

## 首版限制

- 不验证邮箱真实性，不提供找回密码。
- 暂不支持 GitHub、Google 等 OAuth 登录。
- 不提供云端历史版本恢复；发生冲突时只能在本机与当前云端版本之间选择。
- 媒体文件不进入备份，也不会随「恢复默认设置与数据」自动删除。
