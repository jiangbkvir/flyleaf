(function () {
  var STORAGE_KEY = 'flyleaf.v1.locale'
  var supported = {
    'zh-CN': true,
    'zh-TW': true,
    'en-US': true,
    'ja-JP': true,
  }
  var metadata = {
    'zh-CN': {
      title: '扉页 Flyleaf · 你的一天，从这里翻开',
      description:
        '扉页 Flyleaf —— 你的个人导航首页，一个搜索、书签、壁纸与每日信息起点。',
      toolsTitle: '资讯与工具 · 扉页 Flyleaf',
      toolsDescription:
        '浏览热榜、生活工具与每日信息卡片，并按自己的节奏整理工具仪表盘。',
      boot: '正在载入扉页…',
    },
    'zh-TW': {
      title: '扉頁 Flyleaf · 你的一天，從這裡翻開',
      description:
        '扉頁 Flyleaf —— 你的個人導覽首頁，一個搜尋、書籤、桌布與每日資訊起點。',
      toolsTitle: '資訊與工具 · 扉頁 Flyleaf',
      toolsDescription:
        '瀏覽熱門榜單、生活工具與每日資訊卡片，打造自己的工具儀表盤。',
      boot: '正在載入扉頁…',
    },
    'en-US': {
      title: 'Flyleaf · Your day starts here',
      description:
        'Flyleaf is your personal homepage for search, bookmarks, wallpapers, and daily essentials.',
      toolsTitle: 'News and tools · Flyleaf',
      toolsDescription:
        'Browse trending lists, everyday utilities, and daily information cards in your own tools dashboard.',
      boot: 'Loading Flyleaf…',
    },
    'ja-JP': {
      title: 'Flyleaf · 今日はここから',
      description:
        'Flyleaf は、検索、ブックマーク、壁紙、毎日の情報をまとめるパーソナルホームページです。',
      toolsTitle: 'ニュースとツール · Flyleaf',
      toolsDescription:
        '話題のランキング、生活ツール、毎日の情報カードを自分だけのツールダッシュボードで確認できます。',
      boot: 'Flyleaf を読み込み中…',
    },
  }

  function scriptBase() {
    var script = document.currentScript
    if (!script || !script.src) return '/'
    try {
      var path = new URL(script.src).pathname
      return path.slice(0, path.lastIndexOf('/') + 1) || '/'
    } catch {
      return '/'
    }
  }

  function appPath() {
    var pathname = window.location.pathname || '/'
    var base = scriptBase()
    if (base !== '/' && pathname.indexOf(base) === 0) {
      return '/' + pathname.slice(base.length)
    }
    return pathname || '/'
  }

  function followsVisitorLocale(path) {
    return (
      /^\/u\/[a-z0-9-]+\/?(?:tools)?\/?$/i.test(path) ||
      path.replace(/\/+$/, '') === '/extension-auth'
    )
  }

  function matchLocale(tag) {
    var normalized = String(tag || '')
      .trim()
      .replace(/_/g, '-')
      .toLowerCase()
    if (!normalized) return null
    if (
      normalized === 'zh-tw' ||
      normalized === 'zh-hk' ||
      normalized === 'zh-mo' ||
      normalized.indexOf('zh-hant') === 0
    ) {
      return 'zh-TW'
    }
    if (
      normalized === 'zh' ||
      normalized === 'zh-cn' ||
      normalized === 'zh-sg' ||
      normalized.indexOf('zh-hans') === 0 ||
      normalized.indexOf('zh-') === 0
    ) {
      return 'zh-CN'
    }
    if (normalized === 'ja' || normalized.indexOf('ja-') === 0) return 'ja-JP'
    if (normalized === 'en' || normalized.indexOf('en-') === 0) return 'en-US'
    return null
  }

  function browserLocale() {
    var languages = navigator.languages && navigator.languages.length
      ? navigator.languages
      : [navigator.language]
    for (var index = 0; index < languages.length; index += 1) {
      var matched = matchLocale(languages[index])
      if (matched) return matched
    }
    return 'en-US'
  }

  function readPreference() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY)
      if (raw === 'system' || supported[raw]) return raw
      for (var index = 0; index < localStorage.length; index += 1) {
        var key = localStorage.key(index)
        if (key && key.indexOf('flyleaf.') === 0 && key !== STORAGE_KEY) {
          return 'zh-CN'
        }
      }
    } catch {
      // Keep the browser default when storage is unavailable.
    }
    return 'system'
  }

  function resolveLocale(preference) {
    return preference === 'system' ? browserLocale() : preference
  }

  function applyMetadata(locale, path) {
    var copy = metadata[locale] || metadata['en-US']
    var isTools = /\/tools\/?$/i.test(path)
    document.documentElement.lang = locale
    document.title = isTools ? copy.toolsTitle : copy.title
    var description = document.querySelector('meta[name="description"]')
    if (description) {
      description.setAttribute(
        'content',
        isTools ? copy.toolsDescription : copy.description,
      )
    }
    var status = document.querySelector('[data-boot-status]')
    if (status) status.textContent = copy.boot
  }

  var path = appPath()
  var visitor = followsVisitorLocale(path)
  var preference = visitor ? 'system' : readPreference()
  if (!visitor) {
    try {
      localStorage.setItem(STORAGE_KEY, preference)
    } catch {
      // The in-memory preference still applies to this page load.
    }
  }
  applyMetadata(resolveLocale(preference), path)
})()
