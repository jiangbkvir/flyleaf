import { describe, expect, it } from 'vitest'
import { describeCron, nextCronRuns, parseCron } from '@/lib/model/widgets/cron'
import enUS from '@/widgets/components/cron/i18n/en-US'
import { translateMessage } from '@/lib/i18n/translate'

const translateEnglish = (key: string, params?: Record<string, string | number | undefined>) =>
  translateMessage(enUS, key, 'en-US', params)

function dates(expression: string, from: Date, count = 3) {
  return nextCronRuns(expression, count, from).map((date) => {
    const pad = (value: number) => String(value).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
      date.getHours(),
    )}:${pad(date.getMinutes())}`
  })
}

describe('parseCron', () => {
  it('解析步长、范围和列表', () => {
    const parsed = parseCron('*/15 9-18 1,15 * 1-5')
    expect(parsed.valid).toBe(true)
    expect(parsed.fields?.minute).toEqual([0, 15, 30, 45])
    expect(parsed.fields?.hour).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17, 18])
    expect(parsed.fields?.day).toEqual([1, 15])
    expect(parsed.fields?.weekday).toEqual([1, 2, 3, 4, 5])
  })

  it('星期 7 归一为星期日', () => {
    const parsed = parseCron('0 0 * * 7')
    expect(parsed.valid).toBe(true)
    expect(parsed.fields?.weekday).toEqual([0])
  })

  it('支持月份和星期别名', () => {
    const parsed = parseCron('0 9 * jan mon')
    expect(parsed.valid).toBe(true)
    expect(parsed.fields?.month).toEqual([1])
    expect(parsed.fields?.weekday).toEqual([1])
  })

  it('支持 @daily 等别名', () => {
    const parsed = parseCron('@daily')
    expect(parsed.valid).toBe(true)
    expect(parsed.parts).toEqual(['0', '0', '*', '*', '*'])
  })

  it('拒绝超出范围的值和错误段数', () => {
    expect(parseCron('61 * * * *').valid).toBe(false)
    expect(parseCron('61 * * * *').error).toContain('分钟')
    expect(parseCron('* * *').error).toContain('5 段')
    expect(parseCron('* * * * 8').valid).toBe(false)
  })
})

describe('describeCron', () => {
  it('生成常用中文描述', () => {
    expect(describeCron('*/5 * * * *')).toBe('每 5 分钟执行')
    expect(describeCron('0 9 * * 1-5')).toBe('工作日 09:00 执行')
    expect(describeCron('30 8 * * 1')).toBe('每周一 08:30 执行')
    expect(describeCron('0 0 1 * *')).toBe('每月 1 日 00:00 执行')
    expect(describeCron('0 0 1 1 *')).toBe('每年 1 月 1 日 00:00 执行')
    expect(describeCron('@daily')).toBe('每天 00:00 执行')
  })

  it('无效表达式返回空描述', () => {
    expect(describeCron('bad cron')).toBe('')
  })

  it('按英文语言包生成星期描述', () => {
    expect(describeCron('30 8 * * 1', translateEnglish)).toBe('Every Monday at 08:30')
    expect(describeCron('0 9 * * 1-5', translateEnglish)).toBe('Weekdays at 09:00')
  })
})

describe('nextCronRuns', () => {
  it('计算每 15 分钟的后续执行时间', () => {
    expect(dates('*/15 * * * *', new Date(2026, 11, 1, 10, 3))).toEqual([
      '2026-12-01 10:15',
      '2026-12-01 10:30',
      '2026-12-01 10:45',
    ])
  })

  it('跨天计算每日 9 点', () => {
    expect(dates('0 9 * * *', new Date(2026, 11, 1, 10, 0), 2)).toEqual([
      '2026-12-02 09:00',
      '2026-12-03 09:00',
    ])
  })

  it('日期与星期同时限制时按“或”匹配', () => {
    expect(dates('0 0 1 * 1', new Date(2026, 11, 1, 0, 0), 2)).toEqual([
      '2026-12-07 00:00',
      '2026-12-14 00:00',
    ])
  })

  it('步长日期或星期也视为受限字段', () => {
    expect(dates('0 0 */2 * 1', new Date(2026, 11, 1, 0, 0), 2)).toEqual([
      '2026-12-03 00:00',
      '2026-12-05 00:00',
    ])
    expect(dates('0 0 1 * */2', new Date(2026, 11, 1, 0, 0), 2)).toEqual([
      '2026-12-03 00:00',
      '2026-12-05 00:00',
    ])
  })

  it('无效表达式返回空列表', () => {
    expect(nextCronRuns('bad cron', 3, new Date(2026, 11, 1, 0, 0))).toEqual([])
  })
})
