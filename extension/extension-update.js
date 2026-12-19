export function shouldReloadExtensionTabsOnInstall(details) {
  return details?.reason === 'update'
}

export async function reloadExtensionTabsOnUpdate(runtime, tabs) {
  if (typeof runtime?.getContexts !== 'function') return 0
  if (typeof tabs?.reload !== 'function') return 0

  let contexts
  try {
    contexts = await runtime.getContexts({ contextTypes: ['TAB'] })
  } catch {
    return 0
  }

  if (!Array.isArray(contexts)) return 0

  const tabIds = [
    ...new Set(
      contexts
        .map((context) => context?.tabId)
        .filter((tabId) => Number.isInteger(tabId) && tabId >= 0),
    ),
  ]

  await Promise.allSettled(
    tabIds.map((tabId) => Promise.resolve().then(() => tabs.reload(tabId))),
  )
  return tabIds.length
}

export async function handleExtensionInstalled(details, runtime, tabs) {
  if (!shouldReloadExtensionTabsOnInstall(details)) return 0
  return reloadExtensionTabsOnUpdate(runtime, tabs)
}
