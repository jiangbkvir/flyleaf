import { beforeEach, describe, expect, it } from 'vitest'
import {
  COUNTDOWN_ITEMS_KEY,
  addCountdownItem,
  countdownInfo,
  normalizeCountdownItems,
  readCountdownItems,
  removeCountdownItem,
  resolveCountdownDate,
  todayISO,
  updateCountdownItem,
  writeCountdownItems,
} from '@/lib/model/widgets/countdown'
import { getLunarDateParts, nextLunarOccurrence } from '@/lib/model/widgets/lunar'

describe('倒数日数据', () => {
  it('todayISO 输出 YYYY-MM-DD', () => {
    expect(todayISO(new Date(2026, 11, 1))).toBe('2026-12-01')
  })

  it('addCountdownItem 追加条目', () => {
    const items = addCountdownItem([], { title: '新年', date: '2027-01-01' }, 'id1')
    expect(items).toEqual([{ id: 'id1', title: '新年', date: '2027-01-01' }])
  })

  it('非法日期不追加', () => {
    const items = addCountdownItem([], { title: '坏日期', date: 'bad-date' }, 'id1')
    expect(items).toEqual([])
  })

  it('updateCountdownItem 更新标题与日期', () => {
    const items = updateCountdownItem(
      [{ id: 'id1', title: '旧', date: '2027-01-01' }],
      'id1',
      { title: '新', date: '2027-06-01' },
    )
    expect(items[0]).toEqual({ id: 'id1', title: '新', date: '2027-06-01' })
  })

  it('removeCountdownItem 删除指定条目', () => {
    expect(
      removeCountdownItem(
        [
          { id: 'id1', title: 'a', date: '2027-01-01' },
          { id: 'id2', title: 'b', date: '2027-02-01' },
        ],
        'id1',
      ),
    ).toEqual([{ id: 'id2', title: 'b', date: '2027-02-01' }])
  })

  it('normalizeCountdownItems 过滤非法条目', () => {
    expect(
      normalizeCountdownItems([
        { id: 'ok', title: '有效', date: '2027-01-01' },
        { id: 'bad', date: 'bad' },
        { id: 'no-date', title: '无日期' },
        'not-an-object',
      ]),
    ).toEqual([{ id: 'ok', title: '有效', date: '2027-01-01' }])
  })

  it('countdownInfo 区分未来、今天、过去', () => {
    const future = new Date()
    future.setDate(future.getDate() + 5)
    expect(countdownInfo(todayISO(future))).toMatchObject({ days: 5, text: '天后', kind: 'future' })

    expect(countdownInfo(todayISO())).toMatchObject({ days: 0, text: '就是今天', kind: 'today' })

    const past = new Date()
    past.setDate(past.getDate() - 5)
    expect(countdownInfo(todayISO(past))).toMatchObject({ days: 5, text: '天前', kind: 'past' })
  })

  it('农历条目解析下一次公历日期', () => {
    const items = addCountdownItem(
      [],
      { title: '春节', calendar: 'lunar', lunarMonth: 1, lunarDay: 1 },
      'id1',
      new Date(2026, 11, 1),
    )
    expect(items).toEqual([
      {
        id: 'id1',
        title: '春节',
        date: '2027-02-07',
        calendar: 'lunar',
        lunarMonth: 1,
        lunarDay: 1,
      },
    ])
    expect(countdownInfo(items[0], new Date(2026, 11, 1))).toMatchObject({
      days: 68,
      kind: 'future',
    })
  })

  it('农历今年已过时顺延到明年', () => {
    expect(
      resolveCountdownDate(
        {
          id: 'id1',
          title: '春节',
          date: '2027-02-07',
          calendar: 'lunar',
          lunarMonth: 1,
          lunarDay: 1,
        },
        new Date(2027, 1, 8),
      ),
    ).toBe('2028-01-26')
  })

  it('农历闰月不会被普通月份命中', () => {
    const next = nextLunarOccurrence(6, 1, new Date(2025, 6, 20))
    expect(next ? todayISO(next) : null).toBe('2026-07-14')
  })

  it('编辑公历条目为农历时清除旧日期', () => {
    const items = updateCountdownItem(
      [{ id: 'id1', title: '旧', date: '2027-01-01' }],
      'id1',
      { title: '中秋', calendar: 'lunar', lunarMonth: 8, lunarDay: 15 },
      new Date(2026, 11, 1),
    )
    expect(items[0]).toEqual({
      id: 'id1',
      title: '中秋',
      date: '2027-09-15',
      calendar: 'lunar',
      lunarMonth: 8,
      lunarDay: 15,
    })
  })

  it('编辑农历条目为公历时清除农历字段', () => {
    const items = updateCountdownItem(
      [
        {
          id: 'id1',
          title: '中秋',
          date: '2027-09-15',
          calendar: 'lunar',
          lunarMonth: 8,
          lunarDay: 15,
        },
      ],
      'id1',
      { title: '国庆', date: '2027-10-01' },
      new Date(2026, 11, 1),
    )
    expect(items[0]).toEqual({ id: 'id1', title: '国庆', date: '2027-10-01' })
  })

  it('旧版无 calendar 数据按公历读回', () => {
    expect(
      normalizeCountdownItems([{ id: 'old', title: '旧数据', date: '2027-01-01' }]),
    ).toEqual([{ id: 'old', title: '旧数据', date: '2027-01-01' }])
  })

  it('农历非法月日不追加', () => {
    expect(
      addCountdownItem(
        [],
        { title: '坏农历', calendar: 'lunar', lunarMonth: 13, lunarDay: 1 },
        'id1',
      ),
    ).toEqual([])
  })
})

describe('农历日期工具', () => {
  it('getLunarDateParts 解析正月初一', () => {
    expect(getLunarDateParts(new Date(2026, 1, 17))).toMatchObject({
      month: 1,
      day: 1,
      leap: false,
      monthName: '正月',
      dayName: '初一',
    })
  })

  it('getLunarDateParts 标记闰月', () => {
    expect(getLunarDateParts(new Date(2025, 6, 25))).toMatchObject({
      month: 6,
      day: 1,
      leap: true,
      monthName: '闰六月',
    })
  })

  it('nextLunarOccurrence 返回下一次公历日期', () => {
    const next = nextLunarOccurrence(1, 1, new Date(2026, 11, 1))
    expect(next ? todayISO(next) : null).toBe('2027-02-07')
  })
})

describe('倒数日存储', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('无存储时返回空数组', () => {
    expect(readCountdownItems()).toEqual([])
  })

  it('写入并读回', () => {
    const items = [{ id: 'id1', title: '新年', date: '2027-01-01' }]
    writeCountdownItems(items)
    expect(readCountdownItems()).toEqual(items)
  })

  it('损坏的存储返回空数组', () => {
    window.localStorage.setItem(COUNTDOWN_ITEMS_KEY, '{bad json')
    expect(readCountdownItems()).toEqual([])
  })
})
