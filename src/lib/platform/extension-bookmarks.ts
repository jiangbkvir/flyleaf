import { IS_EXTENSION_BUILD } from './runtime'
import type { MessageTranslator } from '@/lib/i18n/types'
import { translateCurrentMessage } from '@/lib/i18n/current'
import { LocalizedError } from '@/lib/i18n/errors'
import type { NavNode } from '@/lib/model/bookmarks/chrome-bookmarks'

interface ChromeBookmarkApiNode {
  id: string
  title?: string
  url?: string
  children?: ChromeBookmarkApiNode[]
}

interface ChromeBookmarksApi {
  getTree(): Promise<ChromeBookmarkApiNode[]>
}

interface ChromePermissionsApi {
  request?(permissions: { permissions: string[] }): Promise<boolean>
}

interface ExtensionBookmarkChrome {
  bookmarks?: ChromeBookmarksApi
  permissions?: ChromePermissionsApi
}

function extensionChrome(): ExtensionBookmarkChrome | null {
  if (!IS_EXTENSION_BUILD) return null
  return (
    globalThis as typeof globalThis & {
      chrome?: ExtensionBookmarkChrome
    }
  ).chrome ?? null
}

function toNavNode(node: ChromeBookmarkApiNode): NavNode {
  if (node.url) {
    return { type: 'link', title: node.title ?? '', href: node.url }
  }
  return {
    type: 'folder',
    title: node.title ?? '',
    children: (node.children ?? []).map(toNavNode),
  }
}

function normalizeFolderTitle(value: string | undefined): string {
  return (value ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase()
}

const BOOKMARK_BAR_TITLES = new Set([
  '书签栏',
  '書籤列',
  '書籤工具列',
  'bookmarks bar',
  'bookmarks toolbar',
  'ブックマーク バー',
])

const OTHER_BOOKMARKS_TITLES = new Set([
  '其他书签',
  '其他書籤',
  'other bookmarks',
  'その他のブックマーク',
])

function bookmarkRootCandidates(
  tree: ChromeBookmarkApiNode[],
): ChromeBookmarkApiNode[] {
  if (
    tree.length === 1 &&
    tree[0].id === '0' &&
    Array.isArray(tree[0].children)
  ) {
    return tree[0].children
  }
  return tree
}

function isImportableBookmarkRoot(node: ChromeBookmarkApiNode): boolean {
  if (node.url || node.id === '3') return false
  if (node.id === '1' || node.id === '2') return true
  const title = normalizeFolderTitle(node.title)
  return BOOKMARK_BAR_TITLES.has(title) || OTHER_BOOKMARKS_TITLES.has(title)
}

export async function readBrowserBookmarks(
  translate: MessageTranslator = translateCurrentMessage,
): Promise<Array<{ title: string; children: NavNode[] }>> {
  const api = extensionChrome()
  if (!api?.permissions?.request) {
    throw new LocalizedError(translate('settingsData.bookmarkExtensionUnavailable'))
  }

  const permission = { permissions: ['bookmarks'] }
  let granted: boolean
  try {
    granted = await api.permissions.request(permission)
  } catch {
    throw new LocalizedError(translate('settingsData.bookmarkReadFailed'))
  }
  if (!granted) {
    throw new LocalizedError(translate('settingsData.bookmarkPermissionDenied'))
  }
  const bookmarks = api.bookmarks
  if (!bookmarks?.getTree) {
    throw new LocalizedError(translate('settingsData.bookmarkExtensionUnavailable'))
  }

  let tree: ChromeBookmarkApiNode[]
  try {
    tree = await bookmarks.getTree()
  } catch {
    throw new LocalizedError(translate('settingsData.bookmarkReadFailed'))
  }

  return bookmarkRootCandidates(tree)
    .filter(isImportableBookmarkRoot)
    .map((root) => {
      const folder = toNavNode(root)
      return folder.type === 'folder'
        ? { title: folder.title, children: folder.children }
        : { title: '', children: [folder] }
    })
}
