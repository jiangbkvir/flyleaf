try {
  const saved = JSON.parse(localStorage.getItem('flyleaf.v1.settings') || 'null')
  const appearance = saved && saved.appearance
  let scheme = appearance && appearance.scheme
  if (!scheme || scheme === 'auto') {
    scheme =
      appearance && appearance.wallpaper && appearance.wallpaper.kind !== 'color'
        ? 'dark'
        : 'light'
  }
  document.documentElement.dataset.scheme = scheme
  if (appearance && appearance.accent) {
    document.documentElement.style.setProperty('--accent', appearance.accent)
  }
} catch {
  document.documentElement.dataset.scheme = 'dark'
}
