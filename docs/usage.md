# Flyleaf Usage Guide

[English](./usage.md) | [简体中文](./usage.zh-CN.md)

Flyleaf is a local-first personal start page built around search, time, bookmarks, wallpapers, and a configurable widget dashboard. Most features work without registration or a backend.

This guide covers the hosted editions, browser extension, everyday features, visual assets, and user-facing limits. Storage details, backup behavior, and security rules are covered in [Data and Security](./data-and-security.md). Self-hosting and release setup are covered in [Deployment](./deployment.md) and [Development](./development.md).

## Choose How to Use Flyleaf

### Hosted web versions

| Edition | URL | Main capabilities |
| --- | --- | --- |
| GitHub Pages | https://jiangbkvir.github.io/flyleaf/ | Static, no sign-in, browser-local data |
| Cloudflare custom domain | https://nav.diaomao.icu/ | Account sync, public homepage, cloud media |
| Cloudflare Workers default domain | https://flyleaf.jiangbkvir.workers.dev/ | Same Cloudflare features on the default domain |

Use the GitHub Pages edition for a no-account start page whose data stays in the current browser. Use a Cloudflare edition when you need cross-device sync, cloud media, or a public homepage. The static edition hides account, sync, and public-homepage entry points.

### Browser extension

The Chrome and Edge Chromium extension replaces the browser's new-tab page with Flyleaf. Its local configuration is separate from the web edition's browser storage. After signing in, account sync remains available.

In the extension, **Import browser bookmarks** requests the optional `bookmarks` permission on demand and opens a merge preview. The hosted web edition does not show this action and continues to use bookmark HTML files.

#### Install from the Chrome Web Store

1. Open the [Flyleaf Chrome Web Store listing](https://chromewebstore.google.com/detail/kogojngabjhbfjiabciocdlbgimplaab).
2. Select **Add to Chrome** and confirm the requested permissions.
3. Open a new tab and confirm that Flyleaf replaces the new-tab page.
4. Store installations update automatically. Edge Chromium can install the compatible package from the Chrome Web Store.

#### Load a packaged extension manually

Use this method for testing a build, offline installation, or when the store version is unavailable.

1. Open [GitHub Releases](https://github.com/jiangbkvir/flyleaf/releases/latest) and download `flyleaf-extension-v<version>.zip`. To build locally, run `npm ci && npm run build:extension` and use the generated `dist-extension/` directory.
2. If you downloaded the ZIP, extract it to a directory that contains `manifest.json`. Keep that directory in a fixed location; do not delete or move it after installation.
3. Open `chrome://extensions/` in Chrome or `edge://extensions/` in Edge Chromium.
4. Enable **Developer mode**, select **Load unpacked**, and choose the directory containing `manifest.json`.
5. Open a new tab to confirm that Flyleaf has taken over the new-tab page.

Manually loaded extensions do not update automatically. After downloading a new build, select **Reload** on the extension management page. Do not enable the store version and a manually loaded version at the same time; both would compete for the new-tab page.

### Local-only mode and optional accounts

Flyleaf works without registration or sign-in. Search, bookmarks, wallpapers, themes, widgets, import, export, and other local features remain available. An account adds two primary capabilities:

- Sync settings, search engines, categories, and sites across devices.
- Publish a public homepage at `/u/<slug>`.

When the deployment enables Turnstile, registration and sign-in include a human-verification step.

## Core Features

### Search and engine library

- Use the unified search box to search with the active engine, or enter a URL to open it directly. Press `/` to focus the box and Enter to submit.
- Choose from 51 built-in engines across 8 categories: Search, AI, Community, Media, Shopping, Lifestyle, Tools, and Images. Enable or hide engines, add custom engines, drag to reorder, and restore the defaults.
- Show either icons only or full engine names, choose whether results open in a new tab, and optionally display the daily quote in the search box.

### Time, date, and lunar calendar

- Display the clock, date, weekday, and lunar calendar. You can hide individual elements, show seconds, switch between 12-hour and 24-hour time, and use formats such as `YYYY-MM-DD` or `YYYYMMDD`.
- Use a frosted clock card or the plain style, and optionally enable the full-screen clock shortcut in the top-right corner of the homepage.

### Bookmarks and frequent sites

- Organize sites by category, one-level group, and URL card. Add, edit, hide, delete, move, and reorder categories, groups, and sites.
- Toggle site navigation on the homepage, and use the Frequent category to show up to 12 sites ranked by click count.
- Use quick-add controls for new bookmarks and switch the active category without opening the full settings panel.

### Settings and personalization

- Open the settings drawer on desktop or the bottom sheet on mobile. The four tabs cover Appearance, Search, Sites, and General.
- Control light, dark, or automatic appearance, accent color, card opacity, homepage layout, search behavior, site management, account data, and backups. The wallpaper library is available directly from the appearance controls.

### Widget dashboard

- Open `/tools` to use 30 widgets grouped into News, Productivity, Lifestyle, Tools, and Other.
- Add cards, drag them into a layout, resize them, merge compatible cards into a group, rename, duplicate, ungroup, or remove them. Each widget keeps its own configuration.
- Widgets that fetch external data provide a visible refresh action. Existing content remains visible while refreshing, and a failing widget is isolated from the rest of the dashboard.

### Accounts and synchronization

- Flyleaf keeps local data as the primary working copy. After signing in, changes to settings, engines, categories, and sites synchronize across devices.
- Custom media is available to signed-in users and counts toward the account quota. Local media remains readable when it is already present on the device.
- If the same account is edited on multiple devices at once, Flyleaf detects the version conflict and lets you keep the local or current cloud version instead of silently overwriting either one.

### Public homepage

- Enable sharing and set a slug to publish a homepage at `/u/<slug>`.
- The public page reads live account data rather than a static snapshot.
- Hidden categories, groups, sites, favorites, and the account email are not returned to visitors.
- Disabling sharing makes the public URL return 404 immediately. Access to shared custom media follows the homepage's public state.

### Backup, import, and restore

- **Export backup** downloads a JSON file containing settings, search engines, categories, and sites.
- **Import backup** supports both overwrite and merge modes.
- **Import Chrome bookmarks** accepts Chrome's exported HTML file. Folders become categories and groups, categories with the same name are merged, and duplicate URLs are skipped.
- **Import browser bookmarks (extension only)** requests the optional bookmarks permission after you click it, reads Bookmarks bar and Other bookmarks, and opens a merge preview. Expand categories and groups to choose individual bookmarks. Cancelling, denying permission, or leaving bookmarks unchecked writes nothing and never overwrites themes, search engines, layouts, or tool data.
- **Restore defaults** clears local data and refreshes the page. It does not delete cloud data.

## Wallpapers, Themes, and Assets

### Wallpaper library

- Official wallpapers are original SVG assets stored in `public/wallpapers/official/`.
- Bing daily wallpapers are loaded through a public API. When the request fails, Flyleaf uses the bundled snapshot at `public/data/bing-wallpapers.json`. Copyright remains with Bing and the original authors.
- Choose from 31 built-in dynamic MP4 wallpapers. If a video cannot load, Flyleaf falls back to its poster image.
- Use solid-color wallpapers, upload local images or videos, and save wallpapers to favorites for quick switching.
- Wallpaper changes apply immediately. Preview and adjust the selected wallpaper without leaving the library.

### Themes and visual tuning

- Choose automatic, light, or dark appearance, set the accent color, and adjust card background opacity.
- Solid wallpapers support soft glow, aurora, twilight, diffuse, and paper effects, plus adjustable blur.
- Image and video wallpapers support overlay strength, background blur, and Cover or Contain fit modes.

### Icons and related assets

- Site and search-engine icons are requested from `icon.horse`. If that service fails, Flyleaf falls back to DuckDuckGo icons and then to a colored block with the first character.
- Official and dynamic wallpaper files live under `public/wallpapers/`; the Bing fallback snapshot lives under `public/data/`.
- Pixel-heavy local wallpapers are stored separately from the JSON backup and must be selected again after moving to another device.

## Usage Limits and Recommendations

### Edition differences

- The GitHub Pages edition has no account sync, cloud media, or public homepage.
- The browser extension keeps local configuration separate from the hosted web edition, although both can use the same account for sync.
- A manually loaded extension does not update automatically. Enable either the store version or the manual version, never both.

### Account and media quotas

- Each account has 500MB of media storage.
- A single image may be up to 10MB, and a single video may be up to 30MB.
- The public homepage JSON payload may be up to 2MB.
- Media that exceeds these limits is rejected. Custom media is not included in the JSON backup.

### Local data and recovery

- Clearing browser site data removes local settings, cached data, and local media from that browser.
- Export a backup before clearing site data, changing browsers, or moving to another device.
- Restoring defaults removes local data only; cloud data remains until it is changed or removed through the account tools.

### First-release limitations

- Email addresses are not verified, and credential recovery is not available.
- GitHub and Google OAuth sign-in are not supported.
- Cloud history restoration is not available. A conflict can only be resolved by choosing the local or current cloud version.
- Chrome Web Store availability depends on review. GitHub Releases and manual loading remain available fallbacks.

## Related Documentation

- [Data and Security](./data-and-security.md): storage locations, synchronization behavior, backup format, public-page privacy, and security rules.
- [Deployment](./deployment.md): Cloudflare setup, D1 and R2 initialization, secrets, GitHub Actions, Pages, and Turnstile.
- [Development](./development.md): local development, commands, project structure, widget conventions, testing, and release rules.
