import type { BookmarkCategory, BookmarkGroup, LinkItem } from '@/types'
import { reindexCategories } from '@/lib/model/bookmarks/site-data'
import { hashString, normalizeUrl } from '@/lib/utils'
import type { MessageTranslator } from '@/lib/i18n/types'
import { translateCurrentMessage } from '@/lib/i18n/current'

/**
 * Chrome 浏览器导出的 Netscape 书签 HTML（bookmarks_*.html）解析器。
 * 顶层文件夹（或“书签栏”）映射为分类，任意层级的子文件夹拍平为
 * 「父 / 子」形式的分组名。
 */

export interface ChromeBookmarkParseResult {
  categories: BookmarkCategory[]
  totalLinks: number
  skipped: number
  topLevelFolders: string[]
}

export interface ChromeMergeResult {
  categories: BookmarkCategory[]
  addedCategories: number
  mergedCategories: number
  addedLinks: number
  skippedLinks: number
}

export interface NavFolder {
  type: 'folder'
  title: string
  children: NavNode[]
}

export interface NavLink {
  type: 'link'
  title: string
  href: string
}

export type NavNode = NavFolder | NavLink

interface ParseState {
  seenUrls: Set<string>
  totalLinks: number
  skipped: number
}

function decodeEntities(input: string): string {
  if (!input.includes('&')) return input
  if (typeof document === 'undefined') {
    return input
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
  }
  const textarea = document.createElement('textarea')
  textarea.innerHTML = input
  return textarea.value
}

function cleanTitle(value: string): string {
  return decodeEntities(value)
    .replace(/\s+/g, ' ')
    .trim()
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function uniqueName(
  raw: string,
  used: Set<string>,
  fallback: string,
): string {
  const base = cleanTitle(raw) || fallback
  if (!used.has(base)) {
    used.add(base)
    return base
  }
  let index = 2
  while (used.has(`${base} ${index}`)) index += 1
  const next = `${base} ${index}`
  used.add(next)
  return next
}

function uniqueId(base: string, used: Set<string>): string {
  if (!used.has(base)) {
    used.add(base)
    return base
  }
  let index = 2
  while (used.has(`${base}_${index}`)) index += 1
  const next = `${base}_${index}`
  used.add(next)
  return next
}

function extractLink(node: NavLink, state: ParseState): LinkItem | null {
  const href = (node.href ?? '').trim()
  if (!href || /^(about:|chrome:|edge:|javascript:|data:)/i.test(href)) {
    return null
  }
  const normalized = href.startsWith('//') ? `https:${href}` : normalizeUrl(href)
  let parsed: URL
  try {
    parsed = new URL(normalized)
  } catch {
    return null
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
  const url = parsed.toString()
  if (state.seenUrls.has(url)) return null
  state.seenUrls.add(url)
  return {
    id: `chrome_${hashString(url).toString(36)}`,
    title: cleanTitle(node.title) || hostOf(url),
    url,
    order: 0,
    visible: true,
  }
}

function collectGroups(
  nodes: NavNode[],
  path: string[],
  categoryName: string,
  groups: BookmarkGroup[],
  state: ParseState,
  usedGroupNames: Set<string>,
  usedGroupIds: Set<string>,
  translate: MessageTranslator,
): void {
  const directLinks: LinkItem[] = []
  nodes.forEach((node) => {
    if (node.type !== 'link') return
    const link = extractLink(node, state)
    if (link) {
      directLinks.push(link)
      state.totalLinks += 1
    } else {
      state.skipped += 1
    }
  })

  if (directLinks.length > 0) {
    const defaultGroup = translate('bookmarkImport.defaultGroup')
    const rawName = path.length > 0 ? path.join(' / ') : defaultGroup
    const name = uniqueName(rawName, usedGroupNames, defaultGroup)
    groups.push({
      id: uniqueId(
        `chrome_grp_${hashString(`${categoryName}:${name}`).toString(36)}`,
        usedGroupIds,
      ),
      name,
      order: groups.length,
      visible: true,
      links: directLinks.map((link, index) => ({ ...link, order: index })),
    })
  }

  nodes.forEach((node) => {
    if (node.type !== 'folder') return
    collectGroups(
      node.children,
      [...path, cleanTitle(node.title) || translate('bookmarkImport.untitledGroup')],
      categoryName,
      groups,
      state,
      usedGroupNames,
      usedGroupIds,
      translate,
    )
  })
}

/**
 * 解析 Netscape 书签 HTML。
 * - 顶层文件夹为分类；若只有一个顶层文件夹（如“书签栏”），
 *   则把它的直接子文件夹作为分类，书签栏中的直属链接单独成类。
 * - 分类下的直属链接进入“默认分组”。
 * - 任意深度的子文件夹递归拍平为「父 / 子」分组名。
 */
export function parseChromeBookmarksHtml(
  html: string,
  translate: MessageTranslator = translateCurrentMessage,
): ChromeBookmarkParseResult {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const root = doc.querySelector('dl')?.parentElement ?? doc.body
  const rootNodes = readFolder(root)
  const topFolders = rootNodes.filter((node): node is NavFolder => node.type === 'folder')
  const rootLinks = rootNodes.filter((node): node is NavLink => node.type === 'link')

  let sourceFolders: Array<{ title: string; children: NavNode[] }> = []
  if (topFolders.length === 1 && topFolders[0].children.some((node) => node.type === 'folder')) {
    const top = topFolders[0]
    const topLinks = top.children.filter((node): node is NavLink => node.type === 'link')
    sourceFolders = top.children
      .filter((node): node is NavFolder => node.type === 'folder')
      .map((node) => ({ title: node.title, children: node.children }))
    if (topLinks.length > 0) {
      sourceFolders.push({ title: top.title, children: topLinks })
    }
  } else if (topFolders.length > 0) {
    sourceFolders = topFolders.map((node) => ({ title: node.title, children: node.children }))
  } else if (rootLinks.length > 0) {
    sourceFolders = [
      { title: translate('bookmarkImport.chromeBookmarks'), children: rootLinks },
    ]
  }

  if (rootLinks.length > 0 && topFolders.length > 0) {
    sourceFolders.push({
      title: translate('bookmarkImport.chromeBookmarks'),
      children: rootLinks,
    })
  }

  return parseBrowserBookmarkTree(sourceFolders, translate)
}

/**
 * 解析浏览器书签 API 返回的统一节点树。
 * 调用方负责选择作为分类的书签栏节点，解析器只负责转换、过滤和排序。
 */
export function parseBrowserBookmarkTree(
  sourceFolders: Array<{ title: string; children: NavNode[] }>,
  translate: MessageTranslator = translateCurrentMessage,
): ChromeBookmarkParseResult {
  const state: ParseState = { seenUrls: new Set(), totalLinks: 0, skipped: 0 }
  const usedCategoryNames = new Set<string>()
  const usedCategoryIds = new Set<string>()
  const usedGroupIds = new Set<string>()
  const categories: BookmarkCategory[] = []
  const topLevelFolders: string[] = []

  sourceFolders.forEach((folder) => {
    const categoryName = uniqueName(
      folder.title,
      usedCategoryNames,
      translate('bookmarkImport.untitledCategory'),
    )
    const groups: BookmarkGroup[] = []
    collectGroups(
      folder.children,
      [],
      categoryName,
      groups,
      state,
      new Set(),
      usedGroupIds,
      translate,
    )
    if (groups.length === 0) return
    categories.push({
      id: uniqueId(
        `chrome_cat_${hashString(categoryName).toString(36)}`,
        usedCategoryIds,
      ),
      name: categoryName,
      order: categories.length,
      visible: true,
      groups,
    })
    topLevelFolders.push(categoryName)
  })

  return {
    categories: reindexCategories(categories),
    totalLinks: state.totalLinks,
    skipped: state.skipped,
    topLevelFolders,
  }
}

export function filterBookmarkImport(
  categories: BookmarkCategory[],
  selectedLinkIds: ReadonlySet<string>,
): BookmarkCategory[] {
  const filtered = categories
    .map((category) => ({
      ...category,
      groups: category.groups
        .map((group) => ({
          ...group,
          links: group.links.filter((link) => selectedLinkIds.has(link.id)),
        }))
        .filter((group) => group.links.length > 0)
        .map((group, index) => ({ ...group, order: index })),
    }))
    .filter((category) => category.groups.length > 0)
    .map((category, index) => ({ ...category, order: index }))

  return reindexCategories(filtered)
}

function readFolder(root: ParentNode): NavNode[] {
  const nodes: NavNode[] = []
  const listDl = root.querySelector(':scope > dl')
  if (!listDl) return nodes
  Array.from(listDl.children).forEach((element) => {
    if (element.tagName !== 'DT') return
    const heading = element.querySelector(':scope > h3')
    if (heading) {
      const hasChildren = Boolean(element.querySelector(':scope > dl'))
      nodes.push({
        type: 'folder',
        title: heading.textContent ?? '',
        children: hasChildren ? readFolder(element) : [],
      })
      return
    }
    const anchor = element.querySelector(':scope > a')
    if (anchor) {
      nodes.push({
        type: 'link',
        title: anchor.textContent ?? '',
        href: anchor.getAttribute('href') ?? '',
      })
    }
  })
  return nodes
}

function normalizeName(value: string): string {
  return value.trim().toLocaleLowerCase()
}

/**
 * 把 Chrome 解析结果合并到当前分类：
 * - 新分类追加到末尾；
 * - 同名或同 ID 分类合并分组；
 * - 同名分组合并链接，并按 URL 去重。
 */
export function mergeChromeImport(
  current: BookmarkCategory[],
  incoming: BookmarkCategory[],
): ChromeMergeResult {
  const categories = current.map((category) => ({
    ...category,
    groups: category.groups.map((group) => ({
      ...group,
      links: group.links.map((link) => ({ ...link })),
    })),
  }))
  const categoryById = new Map(categories.map((category, index) => [category.id, index]))
  const categoryByName = new Map(
    categories.map((category, index) => [normalizeName(category.name), index]),
  )
  const usedCategoryIds = new Set(categories.map((category) => category.id))
  const usedGroupIds = new Set(
    categories.flatMap((category) => category.groups.map((group) => group.id)),
  )
  const usedLinkIds = new Set(
    categories.flatMap((category) =>
      category.groups.flatMap((group) => group.links.map((link) => link.id)),
    ),
  )
  let addedCategories = 0
  let mergedCategories = 0
  let addedLinks = 0
  let skippedLinks = 0

  const appendLinks = (
    target: BookmarkGroup,
    sourceLinks: LinkItem[],
    knownUrls: Set<string>,
  ) => {
    sourceLinks.forEach((link) => {
      const urlKey = link.url.trim().toLocaleLowerCase()
      if (knownUrls.has(urlKey)) {
        skippedLinks += 1
        return
      }
      knownUrls.add(urlKey)
      target.links.push({
        ...link,
        id: uniqueId(link.id || `chrome_${hashString(urlKey).toString(36)}`, usedLinkIds),
        order: target.links.length,
      })
      addedLinks += 1
    })
  }

  incoming.forEach((incomingCategory) => {
    const nameKey = normalizeName(incomingCategory.name)
    let targetIndex = categoryById.get(incomingCategory.id) ?? categoryByName.get(nameKey)
    if (targetIndex === undefined) {
      const categoryId = uniqueId(incomingCategory.id, usedCategoryIds)
      const category: BookmarkCategory = {
        ...incomingCategory,
        id: categoryId,
        order: categories.length,
        groups: [],
      }
      const groupById = new Map<string, BookmarkGroup>()
      const groupByName = new Map<string, BookmarkGroup>()
      const knownUrls = new Set<string>()
      incomingCategory.groups.forEach((incomingGroup) => {
        let targetGroup =
          groupById.get(incomingGroup.id) ??
          groupByName.get(normalizeName(incomingGroup.name))
        if (!targetGroup) {
          targetGroup = {
            ...incomingGroup,
            id: uniqueId(incomingGroup.id, usedGroupIds),
            order: category.groups.length,
            links: [],
          }
          category.groups.push(targetGroup)
          groupById.set(targetGroup.id, targetGroup)
          groupByName.set(normalizeName(targetGroup.name), targetGroup)
        }
        appendLinks(targetGroup, incomingGroup.links, knownUrls)
      })
      categories.push(category)
      targetIndex = categories.length - 1
      categoryById.set(categoryId, targetIndex)
      categoryByName.set(nameKey, targetIndex)
      addedCategories += 1
      return
    }

    const target = categories[targetIndex]
    const groupById = new Map(target.groups.map((group) => [group.id, group]))
    const groupByName = new Map(
      target.groups.map((group) => [normalizeName(group.name), group]),
    )
    const knownUrls = new Set(
      target.groups.flatMap((group) =>
        group.links.map((link) => link.url.trim().toLocaleLowerCase()),
      ),
    )
    incomingCategory.groups.forEach((incomingGroup) => {
      let targetGroup =
        groupById.get(incomingGroup.id) ??
        groupByName.get(normalizeName(incomingGroup.name))
      if (!targetGroup) {
        targetGroup = {
          ...incomingGroup,
          id: uniqueId(incomingGroup.id, usedGroupIds),
          order: target.groups.length,
          links: [],
        }
        target.groups.push(targetGroup)
        groupById.set(targetGroup.id, targetGroup)
        groupByName.set(normalizeName(targetGroup.name), targetGroup)
      }
      appendLinks(targetGroup, incomingGroup.links, knownUrls)
    })
    mergedCategories += 1
  })

  return {
    categories: reindexCategories(categories),
    addedCategories,
    mergedCategories,
    addedLinks,
    skippedLinks,
  }
}
