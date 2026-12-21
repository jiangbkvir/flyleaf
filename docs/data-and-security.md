# Data and Security

[English](./data-and-security.md) | [简体中文](./data-and-security.zh-CN.md)

Flyleaf is local-first. This page explains where data is stored, how account sync and conflicts work, what public homepages expose, how backups behave, and which security boundaries apply. For deployment, see the [deployment guide](./deployment.md); for local development and repository rules, see the [development guide](./development.md).

## Storage Model

### Local-only Use

When signed out, all user data stays in the current browser. Small data needed for the first screen is read synchronously from `localStorage`; larger or deferred data is read asynchronously from IndexedDB.

| Data | Storage |
| --- | --- |
| Settings, layout, active wallpaper | `localStorage` · `flyleaf.v1.settings` |
| Categories, groups, sites | `localStorage` · `flyleaf.v1.sites` |
| Search engines and order | `localStorage` · `flyleaf.v1.engines` |
| Memos and to-dos | `IndexedDB` · `flyleaf-documents/documents` · `board` |
| Tool page layout and card settings | `IndexedDB` · `flyleaf-documents/documents` · `tools` |
| Bing wallpaper cache | `IndexedDB` · `flyleaf-documents/documents` · `bing` |
| Board panel position and to-do view preference | `localStorage` · `flyleaf.v1.panel`, `flyleaf.v1.todos-view` |
| Locally uploaded image and video wallpapers | `IndexedDB` · `flyleaf-media/files` |
| Dynamic wallpaper video cache | `IndexedDB` · `flyleaf-wallpaper-cache/videos` |

Browser storage is scoped to the current origin. The hosted site, GitHub Pages static build, and browser extension do not share local data automatically. The static build keeps data in the browser and does not send account, sync, or public-page requests to `/api`. Clearing site data removes the records above, so export a backup before switching devices or clearing browser storage.

### Migration and Recovery

- Legacy board, tools, and Bing caches in `localStorage` migrate when first read. An old key is deleted only after the corresponding IndexedDB write succeeds.
- IndexedDB documents use a `{ schemaVersion: 1, revision, updatedAt, data }` envelope. Writes for the same document are serialized, and concurrent tab writes are checked by revision and merged by field when possible.
- If IndexedDB is unavailable or contains invalid data, Flyleaf falls back to the previous local data. A failed write keeps a local fallback copy with time and generation markers, and the page flushes pending documents when it becomes hidden.
- Board and tool data are not written or synced to an account before asynchronous hydration completes, preventing empty initial state from replacing real data. A cross-tab reset advances the generation and cancels pending debounced writes; if cleanup fails, the current data is retained and the user is asked to retry.

## Signed-in Sync and Quotas

- Local reads and writes remain primary. Changes are synced to D1 with a roughly 900ms debounce through `/api/me/profile`.
- Custom media is read from local `flyleaf-media/files` first and falls back to `/api/media/:id` when missing locally.
- Multiple devices use the profile version to detect conflicts. A stale version is never silently overwritten; Flyleaf asks the user to choose between the local device and the current cloud version. The same choice is required on first sign-in with existing cloud data or when the cloud version is newer.
- Each account has a `500MB` total media quota; a single image is limited to `10MB` and a single video to `30MB`.
- Profile JSON accepted by `/api/me/profile` is limited to `2MB`.
- Cloud profiles are stored in D1 and custom media objects in R2. The [deployment guide](./deployment.md) covers provisioning, migrations, and optional human-verification configuration.

## Public Homepages

- A homepage becomes public only after sharing is enabled and a slug is configured. Its UI routes are `/u/<slug>` and `/u/<slug>/tools`.
- The public API is `/api/public/:slug`. It reads the current D1 record directly and does not use a static snapshot.
- Hidden categories, groups, sites, favorites, and the account email are not returned to visitors. Tool card configurations are also excluded from public data.
- Turning sharing off makes the public routes return `404` immediately.
- Custom wallpapers are served through `/api/media/:id`. The server allows public access only while the owner's homepage remains public; the owner can still read private media with an authenticated session.

## Backup and Chrome Import

### Backup and Restore

- Export downloads `flyleaf-backup-YYYYMMDD.zip`. The archive uses `schemaVersion: 1` and contains settings, search engines, sites, memos and to-dos, and tool page and card settings. Older JSON backups remain importable.
- Import supports replace and merge modes. Replace can remove current categories, while merge keeps current settings and board data and adds missing categories, engines, and compatible tool data.
- Locally uploaded images and videos are not included because of their size. Select those files again after restoring on another device.
- "Restore default settings and data" clears local application records and reloads the page. It does not delete cloud data or locally uploaded media files.

### Chrome Bookmarks

- Import accepts the Netscape bookmark HTML exported by Chrome.
- Top-level folders become categories. Nested folders become groups using `Parent / Child` names; same-name categories merge and duplicate URLs are skipped.
- Import updates only `sites.categories`. Themes, search engines, and layouts are not overwritten. Non-HTTP(S) URLs and unsupported browser-internal links are ignored.
- The browser extension also offers **Import browser bookmarks**. It requests the optional `bookmarks` permission only after an explicit click, then reads titles, URLs, and folders from Bookmarks bar and Other bookmarks while skipping Mobile bookmarks.
- After permission is granted, a category/group/bookmark merge preview is always shown first. Only checked and confirmed items are written. Cancelling, denying permission, or leaving items unchecked writes and uploads nothing; permission can be revoked in Chrome extension details.
- The extension does not read browsing history, open tabs, cookies, or other browsing data, and it performs no silent import, background monitoring, or automatic sync after installation.

## Security Model

- Passwords are stored as PBKDF2 hashes with a random salt and 10 万次 (100,000) iterations; plaintext passwords are never stored. 10 万次 is the current Cloudflare Workers WebCrypto limit.
- Sessions are stored in D1. The browser receives only a random `flyleaf_session` token cookie with `HttpOnly` and `SameSite=Lax`; `Secure` is enabled over HTTPS.
- Login and registration are rate-limited by IP. Turnstile is optional and adds human verification when configured.
- State-changing API requests validate the same-origin `Origin` header. The browser extension uses an allowlisted extension origin and a bearer session for authenticated writes.
- Public homepages and public media are checked on the server; private data returns `404` instead of leaking records.
- Flyleaf does not provide end-to-end encryption. Profile data in D1 and media in R2 are readable by the Cloudflare account operating the deployment, so use a trusted self-hosted deployment for sensitive data.

## First-version Limitations

- Email ownership is not verified, and there is no password recovery.
- GitHub, Google, and other OAuth sign-in providers are not supported.
- There is no cloud history or version restore. A conflict can only be resolved by choosing the local device or the current cloud version.
- Media files are not included in backups and are not removed automatically by "Restore default settings and data".
