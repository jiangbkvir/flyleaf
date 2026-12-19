import { describe, expect, it } from 'vitest'
import {
  CLOCK_DISPLAY_DEFAULTS,
  CLOCK_DISPLAY_THEMES,
  clockDisplayDataSchema,
  findClockDisplayInstanceId,
  formatClockDisplayDate,
  formatClockDisplayTime,
  formatClockDisplayTimeLabel,
  isClockDisplayTheme,
  normalizeClockDisplayData,
  resolveClockDisplayData,
  splitClockDigits,
} from '@/lib/model/widgets/clock-display'
import type { ToolsData } from '@/types'
import { getWidget } from '@/widgets/registry'
import clockDisplayMessages from '@/widgets/components/clock-display/i18n/zh-CN'

describe('时间展示小组件', () => {
  it('使用稳定的默认配置', () => {
    expect(CLOCK_DISPLAY_DEFAULTS).toEqual({
      theme: 'default',
      showDate: true,
      showSeconds: false,
      hour12: false,
      fullscreenTone: 'dark',
    })
  })

  it('提供七种不重复主题', () => {
    expect(CLOCK_DISPLAY_THEMES).toHaveLength(7)
    expect(new Set(CLOCK_DISPLAY_THEMES.map((theme) => theme.id)).size).toBe(7)
    for (const theme of CLOCK_DISPLAY_THEMES) {
      expect(isClockDisplayTheme(theme.id)).toBe(true)
      expect(theme.label.trim()).not.toBe('')
    }
    expect(isClockDisplayTheme('unknown')).toBe(false)
  })

  it('在 24 小时制下保留前导零', () => {
    expect(formatClockDisplayTime(new Date(2026, 0, 2, 0, 5, 9), false)).toEqual({
      hourText: '00',
      minuteText: '05',
      secondText: '09',
      period: '',
      text: '00:05',
    })
  })

  it('正确转换上午与下午的 12 小时制', () => {
    expect(formatClockDisplayTime(new Date(2026, 0, 2, 0, 30), true)).toMatchObject({
      hourText: '12',
      period: '上午',
      text: '12:30',
    })
    expect(formatClockDisplayTime(new Date(2026, 0, 2, 12, 0), true)).toMatchObject({
      hourText: '12',
      period: '下午',
      text: '12:00',
    })
    expect(formatClockDisplayTime(new Date(2026, 0, 2, 23, 59), true)).toMatchObject({
      hourText: '11',
      period: '下午',
      text: '11:59',
    })
  })

  it('按配置决定无障碍时间是否包含秒', () => {
    const time = formatClockDisplayTime(new Date(2026, 0, 2, 8, 5, 9), false)
    expect(formatClockDisplayTimeLabel(time)).toBe('08:05')
    expect(formatClockDisplayTimeLabel(time, true)).toBe('08:05:09')
  })

  it('格式化完整与紧凑日期', () => {
    const date = new Date(2026, 11, 18, 8, 0)
    expect(formatClockDisplayDate(date)).toBe('2026年12月18日 星期五')
    expect(formatClockDisplayDate(date, true)).toBe('12月18日 周五')
  })

  it('拆分数字用于翻页主题', () => {
    expect(splitClockDigits('08')).toEqual(['0', '8'])
  })

  it('允许缺省字段并由组件默认值补齐', () => {
    expect(clockDisplayDataSchema.parse({})).toEqual({})
    expect(
      clockDisplayDataSchema.parse({
        theme: 'flip',
        showDate: false,
        showSeconds: true,
        hour12: true,
        fullscreenTone: 'light',
      }),
    ).toEqual({
      theme: 'flip',
      showDate: false,
      showSeconds: true,
      hour12: true,
      fullscreenTone: 'light',
    })
    expect(clockDisplayDataSchema.safeParse({ theme: 'missing' }).success).toBe(false)
  })

  it('注册为沉浸式全屏组件', () => {
    const definition = getWidget('clock-display')
    expect(definition).toMatchObject({
      id: 'clock-display',
      fillHeight: true,
      fullscreenPresentation: 'immersive',
      autoAdd: false,
    })
    expect(clockDisplayMessages.meta.title).toBe('时间展示')
    expect(definition?.Settings).toBeTypeOf('function')
  })

  it('归一化时保留有效配置并回退非法或缺失字段', () => {
    expect(normalizeClockDisplayData(undefined)).toEqual(CLOCK_DISPLAY_DEFAULTS)
    expect(
      normalizeClockDisplayData({
        theme: 'flip',
        showDate: false,
        showSeconds: true,
        hour12: true,
        fullscreenTone: 'light',
      }),
    ).toEqual({
      theme: 'flip',
      showDate: false,
      showSeconds: true,
      hour12: true,
      fullscreenTone: 'light',
    })
    expect(
      normalizeClockDisplayData({
        theme: 'missing',
        showDate: 'yes',
        fullscreenTone: 'auto',
      }),
    ).toEqual(CLOCK_DISPLAY_DEFAULTS)
  })

  it('优先读取当前工具页的时钟配置，并可回退到其他页面和默认值', () => {
    const tools: ToolsData = {
      schemaVersion: 1,
      activePageId: 'page-2',
      pages: [
        {
          id: 'page-1',
          layout: [{ i: 'clock-display', x: 0, y: 0, w: 4, h: 4 }],
          hidden: [],
        },
        {
          id: 'page-2',
          layout: [
            { i: 'memos', x: 0, y: 0, w: 6, h: 4 },
            {
              i: 'group#1',
              x: 6,
              y: 0,
              w: 6,
              h: 4,
              children: ['weather', 'clock-display#2'],
              activeId: 'clock-display#2',
            },
          ],
          hidden: [],
        },
      ],
      cards: {
        'clock-display': {
          type: 'clock-display',
          data: { theme: 'default', fullscreenTone: 'dark' },
        },
        'clock-display#2': {
          type: 'clock-display',
          data: {
            theme: 'led',
            showDate: false,
            showSeconds: true,
            hour12: true,
            fullscreenTone: 'light',
          },
        },
      },
    }

    expect(findClockDisplayInstanceId(tools)).toBe('clock-display#2')
    expect(resolveClockDisplayData(tools)).toEqual({
      theme: 'led',
      showDate: false,
      showSeconds: true,
      hour12: true,
      fullscreenTone: 'light',
    })

    expect(
      findClockDisplayInstanceId({
        ...tools,
        activePageId: 'page-1',
      }),
    ).toBe('clock-display')
    expect(
      resolveClockDisplayData({
        schemaVersion: 1,
        activePageId: '',
        pages: [],
        cards: {},
      }),
    ).toEqual(CLOCK_DISPLAY_DEFAULTS)
  })

  it('跳过缺少卡片数据的失效实例并继续寻找有效配置', () => {
    const tools: ToolsData = {
      schemaVersion: 1,
      activePageId: 'page-1',
      pages: [
        {
          id: 'page-1',
          layout: [
            { i: 'clock-display#missing', x: 0, y: 0, w: 4, h: 4 },
            { i: 'weather', x: 4, y: 0, w: 4, h: 4 },
            { i: 'clock-display', x: 8, y: 0, w: 4, h: 4 },
          ],
          hidden: [],
        },
      ],
      cards: {
        'clock-display#missing': {
          type: 'clock-display',
          data: { theme: 'comic' },
        },
      },
    }

    expect(findClockDisplayInstanceId(tools)).toBe('clock-display#missing')

    delete tools.cards['clock-display#missing']
    expect(findClockDisplayInstanceId(tools)).toBe('clock-display')

    tools.cards = {
      weather: { type: 'weather', data: {} },
      'clock-display#valid': {
        type: 'clock-display',
        data: { theme: 'flip' },
      },
    }
    tools.pages[0].layout = [
      { i: 'clock-display#missing', x: 0, y: 0, w: 4, h: 4 },
      { i: 'clock-display#valid', x: 4, y: 0, w: 4, h: 4 },
    ]

    expect(findClockDisplayInstanceId(tools)).toBe('clock-display#valid')
  })
})
