import { describe, expect, it } from 'vitest'
import {
  WORLD_CLOCK_CITIES,
  formatClockTime,
  formatDayOffset,
  formatOffsetFromLocal,
  getCalendarDayOffset,
  getTimeZoneOffsetMinutes,
  getZonedTimeParts,
} from '@/lib/model/widgets/world-clock'

const instant = new Date('2026-12-01T04:00:00Z')

describe('世界时钟时区换算', () => {
  it('按 IANA 时区格式化电子时间', () => {
    expect(formatClockTime(instant, 'Asia/Shanghai')).toBe('12:00:00')
    expect(formatClockTime(instant, 'Asia/Tokyo')).toBe('13:00:00')
    expect(formatClockTime(instant, 'Europe/London')).toBe('04:00:00')
    expect(formatClockTime(instant, 'America/New_York')).toBe('23:00:00')
  })

  it('支持隐藏秒和使用 12 小时制', () => {
    expect(formatClockTime(instant, 'Asia/Shanghai', { showSeconds: false })).toBe('12:00')
    expect(
      formatClockTime(instant, 'Asia/Shanghai', { hour12: true, showSeconds: false }),
    ).toBe('下午 12:00')
  })

  it('正确处理夏令时期间的时间', () => {
    expect(formatClockTime(new Date('2026-07-01T12:00:00Z'), 'America/New_York')).toBe(
      '08:00:00',
    )
    expect(
      getTimeZoneOffsetMinutes(new Date('2026-07-01T12:00:00Z'), 'America/New_York'),
    ).toBe(-240)
  })

  it('无效时区安全兜底', () => {
    expect(getZonedTimeParts(instant, 'Not/AZone')).toBeNull()
    expect(formatClockTime(instant, 'Not/AZone')).toBe('--:--')
    expect(getTimeZoneOffsetMinutes(instant, 'Not/AZone')).toBeNull()
    expect(formatOffsetFromLocal(instant, 'Not/AZone')).toBe('—')
  })
})

describe('世界时钟时差与日期', () => {
  it('按本地时区计算时差', () => {
    expect(formatOffsetFromLocal(instant, 'Asia/Shanghai', 0)).toBe('+8h')
    expect(formatOffsetFromLocal(instant, 'America/New_York', 0)).toBe('-5h')
    expect(formatOffsetFromLocal(instant, 'America/New_York', -300)).toBe('本地')
    expect(formatOffsetFromLocal(instant, 'Asia/Kathmandu', 0)).toBe('+5.75h')
  })

  it('判断城市相对基准日期是今天、昨天还是明天', () => {
    expect(getCalendarDayOffset(instant, 'Asia/Shanghai', 'America/New_York')).toBe(1)
    expect(getCalendarDayOffset(instant, 'America/New_York', 'Asia/Shanghai')).toBe(-1)
    expect(getCalendarDayOffset(instant, 'Asia/Tokyo', 'Asia/Shanghai')).toBe(0)
    expect(formatDayOffset(1)).toBe('明天')
    expect(formatDayOffset(-1)).toBe('昨天')
    expect(formatDayOffset(0)).toBe('今天')
    expect(formatDayOffset(3)).toBe('+3 天')
  })

  it('跨年时保留目标城市的年月日', () => {
    const parts = getZonedTimeParts(new Date('2026-12-31T20:00:00Z'), 'Asia/Shanghai')
    expect(parts).toMatchObject({ year: 2027, month: 1, day: 1, hour: 4 })
  })
})

describe('世界时钟城市列表', () => {
  it('城市 ID 唯一且时区有效', () => {
    const ids = WORLD_CLOCK_CITIES.map((city) => city.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(WORLD_CLOCK_CITIES.some((city) => city.name === '北京')).toBe(true)
    WORLD_CLOCK_CITIES.forEach((city) => {
      expect(getZonedTimeParts(instant, city.timeZone)).not.toBeNull()
    })
  })
})
