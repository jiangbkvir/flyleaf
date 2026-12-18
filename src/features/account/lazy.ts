import { lazy } from 'react'

export const AccountDialog = lazy(() =>
  import('./AccountDialog').then((module) => ({ default: module.AccountDialog })),
)

export const PendingDialog = lazy(() =>
  import('./PendingDialog').then((module) => ({ default: module.PendingDialog })),
)

export const ExtensionAuthPage = lazy(() =>
  import('./ExtensionAuthPage').then((module) => ({ default: module.ExtensionAuthPage })),
)

export function preloadAccountDialog() {
  return import('./AccountDialog')
}

export function preloadPendingDialog() {
  return import('./PendingDialog')
}

export function preloadExtensionAuthPage() {
  return import('./ExtensionAuthPage')
}
