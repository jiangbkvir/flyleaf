import type { BookmarkCategory, LinkItem } from '@/types'
import { canonicalLinkKey } from '@/lib/model/bookmarks/frequent-links'
import { hostnameOf } from '@/lib/utils'

export const SEARCH_SUGGESTION_LIMIT = 8

export interface SearchSuggestion {
  key: string
  link: LinkItem
  categoryName: string
  host: string
}

interface RankedSuggestion extends SearchSuggestion {
  score: number
  index: number
}

function scoreSuggestion(
  phrase: string,
  title: string,
  host: string,
  url: string,
  description: string,
) {
  if (title === phrase) return 0
  if (title.startsWith(phrase)) return 1
  if (host.startsWith(phrase)) return 2
  if (title.includes(phrase)) return 3
  if (host.includes(phrase)) return 4
  if (url.includes(phrase)) return 5
  if (description.includes(phrase)) return 6
  return 7
}

export function buildSearchSuggestions(
  categories: BookmarkCategory[],
  query: string,
  limit = SEARCH_SUGGESTION_LIMIT,
): SearchSuggestion[] {
  const phrase = query.trim().toLocaleLowerCase()
  if (!phrase) return []

  const tokens = phrase.split(/\s+/).filter(Boolean)
  const ranked: RankedSuggestion[] = []
  let index = 0

  for (const category of categories) {
    if (!category.visible) continue
    for (const group of category.groups) {
      if (!group.visible) continue
      for (const link of group.links) {
        if (!link.visible) continue

        const title = link.title.toLocaleLowerCase()
        const host = hostnameOf(link.url)
        const normalizedHost = host.toLocaleLowerCase()
        const url = link.url.toLocaleLowerCase()
        const description = (link.description ?? '').toLocaleLowerCase()
        const haystack = `${title}\n${normalizedHost}\n${url}\n${description}`

        if (tokens.every((token) => haystack.includes(token))) {
          ranked.push({
            key: canonicalLinkKey(link.url) || link.url,
            link,
            categoryName: category.name,
            host,
            score: scoreSuggestion(phrase, title, normalizedHost, url, description),
            index,
          })
        }
        index += 1
      }
    }
  }

  const seen = new Set<string>()
  const suggestions: SearchSuggestion[] = []

  for (const item of ranked.sort(
    (a, b) =>
      a.score - b.score ||
      a.link.title.length - b.link.title.length ||
      a.index - b.index,
  )) {
    if (seen.has(item.key)) continue
    seen.add(item.key)
    suggestions.push({
      key: item.key,
      link: item.link,
      categoryName: item.categoryName,
      host: item.host,
    })
    if (suggestions.length >= Math.max(0, limit)) break
  }

  return suggestions
}
