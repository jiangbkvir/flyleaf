import { describe, expect, it } from 'vitest'
import { DEFAULT_SIXTY_API } from '@/lib/api/sixty'
import {
  DEFAULT_WEATHER_CITY,
  formatWeatherDay,
  formatWeatherHour,
  formatWeatherTemperature,
  formatWeatherUpdated,
  normalizeWeather,
  normalizeWeatherCity,
  normalizeWeatherForecast,
  pickUpcomingHours,
  weatherAqiTone,
  weatherCityPresetIndex,
  weatherEndpoint,
  weatherForecastEndpoint,
  weatherGradient,
} from '@/lib/api/weather'

describe('天气接口地址', () => {
  it('使用 query 参数并编码城市名', () => {
    expect(weatherEndpoint(undefined, '上海')).toBe(
      `${DEFAULT_SIXTY_API}/v2/weather?query=%E4%B8%8A%E6%B5%B7`,
    )
    expect(weatherEndpoint('https://60s.example.com/', ' A&B ')).toBe(
      'https://60s.example.com/v2/weather?query=A%26B',
    )
  })

  it('预测接口限制天数范围', () => {
    expect(weatherForecastEndpoint(undefined, '北京')).toBe(
      `${DEFAULT_SIXTY_API}/v2/weather/forecast?query=%E5%8C%97%E4%BA%AC&days=7`,
    )
    expect(weatherForecastEndpoint(undefined, '北京', 0)).toContain('days=1')
    expect(weatherForecastEndpoint(undefined, '北京', 99)).toContain('days=8')
  })

  it('空城市回退默认值并限制长度', () => {
    expect(normalizeWeatherCity('')).toBe(DEFAULT_WEATHER_CITY)
    expect(normalizeWeatherCity('   ')).toBe(DEFAULT_WEATHER_CITY)
    expect(normalizeWeatherCity('  上 海  ')).toBe('上 海')
    expect(normalizeWeatherCity('城'.repeat(60))).toHaveLength(40)
  })

  it('城市预设识别带行政后缀的名称', () => {
    expect(weatherCityPresetIndex('上海市')).toBe(1)
    expect(weatherCityPresetIndex('北京市')).toBe(0)
    expect(weatherCityPresetIndex('杭州市')).toBe(4)
    expect(weatherCityPresetIndex('浙江省')).toBe(-1)
  })
})

describe('normalizeWeather', () => {
  it('归一化完整当前天气', () => {
    const weather = normalizeWeather({
      location: { name: '上海上海', province: '上海省', city: '上海市', county: '' },
      weather: {
        condition: '多云',
        condition_code: '01',
        temperature: 15,
        humidity: 90,
        pressure: '1023',
        precipitation: 0,
        wind_direction: '北风',
        wind_power: '1-3',
        weather_icon: 'https://mat1.gtimg.com/icon.png',
        weather_colors: ['#546481', '#8993AF', 'bad-color'],
        updated: '2026-12-02 00:25:00',
        updated_at: 1796171100000,
      },
      air_quality: { aqi: 28, level: 1, quality: '优', pm25: 15 },
      sunrise: { sunrise_desc: '06:35', sunset_desc: '16:51' },
      life_indices: [
        { key: 'clothes', name: '穿衣', level: '较冷', description: '建议穿外套' },
        { name: '' },
      ],
    })

    expect(weather.location.city).toBe('上海市')
    expect(weather.temperature).toBe(15)
    expect(weather.pressure).toBe(1023)
    expect(weather.colors).toEqual(['#546481', '#8993AF'])
    expect(weather.icon).toBe('https://mat1.gtimg.com/icon.png')
    expect(weather.airQuality).toEqual({
      aqi: 28,
      level: 1,
      quality: '优',
      pm25: 15,
    })
    expect(weather.sunrise).toBe('06:35')
    expect(weather.sunset).toBe('16:51')
    expect(weather.lifeIndices).toEqual([
      { key: 'clothes', name: '穿衣', level: '较冷', description: '建议穿外套' },
    ])
  })

  it('兼容缺失字段与非 HTTP 图标', () => {
    const weather = normalizeWeather({
      weather: { condition: '晴', weather_icon: 'javascript:alert(1)' },
    })

    expect(weather.temperature).toBeNull()
    expect(weather.humidity).toBeNull()
    expect(weather.icon).toBeUndefined()
    expect(weather.colors).toEqual([])
    expect(weather.airQuality).toBeUndefined()
    expect(weather.lifeIndices).toEqual([])
    expect(normalizeWeather(null).condition).toBe('未知')
  })

  it('保留接口返回的城市错误信息', () => {
    const weather = normalizeWeather({
      error: '未找到城市: 不存在。请检查城市名称拼写是否正确',
    })
    expect(weather.error).toContain('未找到城市')
  })
})

describe('normalizeWeatherForecast', () => {
  it('归一化逐小时和逐日预测', () => {
    const forecast = normalizeWeatherForecast({
      location: { city: '北京市' },
      hourly_forecast: [
        {
          datetime: '2026-12-02 00:00',
          temperature: 4,
          condition: '多云',
          weather_icon: 'https://example.com/h.png',
        },
        { datetime: '', temperature: 1 },
      ],
      daily_forecast: [
        {
          date: '2026-12-02',
          day_condition: '多云',
          night_condition: '晴',
          max_temperature: 8,
          min_temperature: -2,
          day_weather_icon: 'https://example.com/d.png',
          night_weather_icon: 'https://example.com/n.png',
          aqi: 47,
          air_quality: '优',
        },
      ],
    })

    expect(forecast.location.city).toBe('北京市')
    expect(forecast.hourly).toEqual([
      {
        datetime: '2026-12-02 00:00',
        temperature: 4,
        condition: '多云',
        icon: 'https://example.com/h.png',
      },
    ])
    expect(forecast.daily[0]).toMatchObject({
      date: '2026-12-02',
      maxTemperature: 8,
      minTemperature: -2,
      aqi: 47,
      airQuality: '优',
    })
    expect(normalizeWeatherForecast(null).daily).toEqual([])
  })

  it('最多保留 8 天和 24 小时', () => {
    const hourly_forecast = Array.from({ length: 30 }, (_, index) => ({
      datetime: `2026-12-02 ${String(index % 24).padStart(2, '0')}:00`,
    }))
    const daily_forecast = Array.from({ length: 12 }, (_, index) => ({
      date: `2026-12-${String(index + 1).padStart(2, '0')}`,
    }))
    const forecast = normalizeWeatherForecast({ hourly_forecast, daily_forecast })
    expect(forecast.hourly).toHaveLength(24)
    expect(forecast.daily).toHaveLength(8)
  })
})

describe('天气展示辅助函数', () => {
  it('筛选即将到来的小时', () => {
    const hours = [
      { datetime: '2026-12-02 00:00', temperature: 1, condition: '晴' },
      { datetime: '2026-12-02 01:00', temperature: 2, condition: '晴' },
      { datetime: '2026-12-02 02:00', temperature: 3, condition: '晴' },
    ]
    const now = new Date(2026, 11, 2, 1, 10).getTime()
    expect(pickUpcomingHours(hours, now, 8).map((hour) => hour.temperature)).toEqual([
      2, 3,
    ])
    expect(pickUpcomingHours(hours, new Date(2027, 0, 1).getTime(), 2)).toHaveLength(2)
  })

  it('格式化温度、日期、小时和更新时间', () => {
    expect(formatWeatherTemperature(4.4)).toBe('4°')
    expect(formatWeatherTemperature(null)).toBe('--°')
    expect(formatWeatherDay('2026-12-02', 0)).toBe('今天')
    expect(formatWeatherDay('2026-12-03', 1)).toBe('明天')
    expect(formatWeatherDay('2026-12-04', 2)).toBe('后天')
    expect(formatWeatherDay('2026-12-05', 3)).toBe('周六')
    expect(formatWeatherHour('2026-12-02 09:00')).toBe('09时')
    expect(formatWeatherUpdated(undefined, '2026-12-02 00:25:00')).toBe('00:25')
    expect(
      formatWeatherUpdated(new Date(2026, 11, 2, 8, 5).getTime(), undefined),
    ).toBe('08:05')
  })

  it('生成安全渐变与空气质量色调', () => {
    expect(weatherGradient([])).toBeUndefined()
    expect(weatherGradient(['#111111'])).toBe('#111111')
    expect(weatherGradient(['#111111', '#222222'])).toBe(
      'linear-gradient(135deg, #111111, #222222)',
    )
    expect(weatherGradient(['red', '#222222'])).toBe('#222222')
    expect(weatherAqiTone('优', 1)).toContain('emerald')
    expect(weatherAqiTone('良', 2)).toContain('lime')
    expect(weatherAqiTone('重度污染', 5)).toContain('red')
  })
})
