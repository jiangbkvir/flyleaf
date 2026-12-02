import { describe, expect, it } from 'vitest'
import {
  EPIC_GAMES_PATH,
  epicDeadlineLabel,
  epicEndpoint,
  formatEpicDate,
  normalizeEpicGames,
} from '@/lib/api/epic'
import { DEFAULT_SIXTY_API } from '@/lib/api/sixty'

describe('Epic 免费游戏接口', () => {
  it('拼接到 60s API 实例', () => {
    expect(EPIC_GAMES_PATH).toBe('/v2/epic')
    expect(epicEndpoint(undefined)).toBe(`${DEFAULT_SIXTY_API}/v2/epic`)
    expect(epicEndpoint('https://60s.example.com/')).toBe(
      'https://60s.example.com/v2/epic',
    )
  })
})

describe('normalizeEpicGames', () => {
  it('归一化完整数据', () => {
    const games = normalizeEpicGames([
      {
        id: 'game-1',
        title: ' Bread and Fred ',
        cover: 'https://cdn.example.com/cover.jpg',
        description: '合作攀岩',
        seller: 'Atari',
        link: 'https://store.epicgames.com/p/bread-and-fred',
        original_price: 47,
        original_price_desc: '¥47.00',
        is_free_now: true,
        free_start: '2026/11/27 00:00:00',
        free_start_at: 1795708800000,
        free_end: '2026/12/04 00:00:00',
        free_end_at: 1796313600000,
      },
    ])

    expect(games).toEqual([
      {
        id: 'game-1',
        title: 'Bread and Fred',
        cover: 'https://cdn.example.com/cover.jpg',
        description: '合作攀岩',
        seller: 'Atari',
        link: 'https://store.epicgames.com/p/bread-and-fred',
        originalPrice: 47,
        originalPriceDesc: '¥47.00',
        isFreeNow: true,
        freeStartAt: 1795708800000,
        freeEndAt: 1796313600000,
      },
    ])
  })

  it('兼容缺失字段并生成兜底价格和时间', () => {
    const [game] = normalizeEpicGames([
      {
        title: '测试游戏',
        original_price: '56',
        free_start: '2026/12/04 00:00:00',
        free_end: '2026/12/11 23:59:59',
        is_free_now: false,
      },
    ])

    expect(game.id).toBe('0-测试游戏')
    expect(game.originalPrice).toBe(56)
    expect(game.originalPriceDesc).toBe('¥56.00')
    expect(game.isFreeNow).toBe(false)
    expect(game.cover).toBeUndefined()
    expect(game.link).toBeUndefined()
    expect(formatEpicDate(game.freeStartAt)).toBe('12/04')
    expect(formatEpicDate(game.freeEndAt)).toBe('12/11')
    expect(epicDeadlineLabel(game)).toBe('12/04 起免费')
  })

  it('过滤空标题和非 HTTP 链接', () => {
    const games = normalizeEpicGames([
      null,
      '文本',
      { title: '   ' },
      {
        title: '有效条目',
        cover: 'javascript:alert(1)',
        link: 'ftp://store.epicgames.com/game',
        original_price: 0,
        original_price_desc: '0',
      },
    ])

    expect(games).toHaveLength(1)
    expect(games[0]).toMatchObject({
      title: '有效条目',
      cover: undefined,
      link: undefined,
      originalPrice: undefined,
      originalPriceDesc: undefined,
      isFreeNow: false,
    })
  })

  it('兼容包裹在 items 或 data 中的数据', () => {
    expect(normalizeEpicGames({ items: [{ title: '条目' }] })).toHaveLength(1)
    expect(normalizeEpicGames({ data: [{ title: '条目' }] })).toHaveLength(1)
    expect(normalizeEpicGames(null)).toEqual([])
    expect(normalizeEpicGames({})).toEqual([])
  })
})

describe('Epic 文案格式化', () => {
  it('格式化日期和免费截止文案', () => {
    expect(formatEpicDate(undefined)).toBe('')
    expect(
      epicDeadlineLabel({
        id: '1',
        title: '游戏',
        isFreeNow: true,
        freeEndAt: new Date(2026, 11, 4).getTime(),
      }),
    ).toBe('免费至 12/04')
    expect(
      epicDeadlineLabel({
        id: '1',
        title: '游戏',
        isFreeNow: false,
      }),
    ).toBe('即将免费')
  })
})
