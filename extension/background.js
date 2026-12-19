import { handleExtensionInstalled } from './extension-update.js'

const { runtime, tabs } = globalThis.chrome

runtime.onInstalled.addListener((details) => {
  void handleExtensionInstalled(details, runtime, tabs)
})
