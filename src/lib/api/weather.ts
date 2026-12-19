import { translateCurrentWidgetMessage } from '@/lib/i18n/current'
import { sixtyEndpoint } from './sixty'

export const DEFAULT_WEATHER_CITY = '北京'

export const WEATHER_CITY_PRESETS = [
  '北京',
  '上海',
  '广州',
  '深圳',
  '杭州',
  '成都',
  '武汉',
  '西安',
  '南京',
  '重庆',
] as const

export function weatherCityPresetIndex(city: string): number {
  const normalized = city
    .trim()
    .replace(/(特别行政区|自治区|省|市)$/, '')
  return WEATHER_CITY_PRESETS.findIndex((preset) => preset === normalized)
}

export interface WeatherLocation {
  name: string
  province: string
  city: string
  county: string
}

export interface WeatherAirQuality {
  aqi: number | null
  level: number | null
  quality: string
  pm25: number | null
}

export interface WeatherLifeIndex {
  key: string
  name: string
  level: string
  description: string
}

export interface WeatherNow {
  location: WeatherLocation
  error?: string
  condition: string
  conditionCode: string
  temperature: number | null
  humidity: number | null
  pressure: number | null
  precipitation: number | null
  windDirection: string
  windPower: string
  icon?: string
  colors: string[]
  updated?: string
  updatedAt?: number
  airQuality?: WeatherAirQuality
  sunrise?: string
  sunset?: string
  lifeIndices: WeatherLifeIndex[]
}

export interface WeatherHour {
  datetime: string
  temperature: number | null
  condition: string
  icon?: string
}

export interface WeatherDay {
  date: string
  dayCondition: string
  nightCondition: string
  maxTemperature: number | null
  minTemperature: number | null
  dayIcon?: string
  nightIcon?: string
  aqi: number | null
  airQuality: string
}

export interface WeatherForecast {
  location: WeatherLocation
  hourly: WeatherHour[]
  daily: WeatherDay[]
}

const WEATHER_CONDITION_KEYS: Record<string, string> = {
  晴: 'clear',
  多云: 'partlyCloudy',
  阴: 'cloudy',
  阵雨: 'showers',
  雷阵雨: 'thunderstorm',
  雷阵雨伴有冰雹: 'thunderHail',
  雨夹雪: 'sleet',
  小雨: 'lightRain',
  中雨: 'moderateRain',
  大雨: 'heavyRain',
  暴雨: 'rainstorm',
  大暴雨: 'heavyRainstorm',
  特大暴雨: 'severeRainstorm',
  阵雪: 'snowShowers',
  小雪: 'lightSnow',
  中雪: 'moderateSnow',
  大雪: 'heavySnow',
  暴雪: 'snowstorm',
  雪: 'snow',
  雾: 'fog',
  冻雨: 'freezingRain',
  沙尘暴: 'sandstorm',
  浮尘: 'dust',
  扬沙: 'blowingSand',
  强沙尘暴: 'severeSandstorm',
  霾: 'haze',
  小到中雨: 'lightToModerateRain',
  中到大雨: 'moderateToHeavyRain',
  大到暴雨: 'heavyToRainstorm',
  暴雨到大暴雨: 'rainstormToHeavy',
  大暴雨到特大暴雨: 'heavyToSevereRainstorm',
  小到中雪: 'lightToModerateSnow',
  中到大雪: 'moderateToHeavySnow',
  大到暴雪: 'heavyToSnowstorm',
  无: 'none',
  未知: 'unknown',
}

const WEATHER_AIR_QUALITY_KEYS: Record<string, string> = {
  优: 'excellent',
  良: 'good',
  轻度污染: 'light',
  中度污染: 'moderate',
  重度污染: 'heavy',
  严重污染: 'severe',
  未知: 'unknown',
}

const WEATHER_LIFE_INDEX_KEYS: Record<string, string> = {
  airconditioner: 'airConditioner',
  allergy: 'allergy',
  carwash: 'carWash',
  chill: 'windChill',
  clothes: 'clothing',
  cold: 'cold',
  comfort: 'comfort',
  diffusion: 'diffusion',
  dry: 'road',
  drying: 'drying',
  fish: 'fishing',
  heatstroke: 'heatstroke',
  makeup: 'makeup',
  mood: 'mood',
  morning: 'morningExercise',
  sports: 'sports',
  sunglasses: 'sunglasses',
  sunscreen: 'sunscreen',
  tourism: 'tourism',
  traffic: 'traffic',
  ultraviolet: 'ultraviolet',
  umbrella: 'umbrella',
}

const WEATHER_LIFE_INDEX_ALIASES: Record<string, string> = {
  空调开启: 'airConditioner',
  过敏: 'allergy',
  洗车: 'carWash',
  风寒: 'windChill',
  穿衣: 'clothing',
  感冒: 'cold',
  舒适度: 'comfort',
  空气污染扩散条件: 'diffusion',
  路况: 'road',
  晾晒: 'drying',
  钓鱼: 'fishing',
  中暑: 'heatstroke',
  化妆: 'makeup',
  心情: 'mood',
  晨练: 'morningExercise',
  运动: 'sports',
  太阳镜: 'sunglasses',
  防晒: 'sunscreen',
  旅游: 'tourism',
  交通: 'traffic',
  紫外线强度: 'ultraviolet',
  雨伞: 'umbrella',
}

const WEATHER_LIFE_LEVEL_KEYS: Record<string, string> = {
  较少开启: 'lessUse',
  极不易发: 'veryLow',
  不易发: 'low',
  较易发: 'fairlyHigh',
  易发: 'high',
  极易发: 'veryHigh',
  不适宜: 'unsuitable',
  较不宜: 'fairlyUnsuitable',
  适宜: 'suitable',
  较适宜: 'fairlySuitable',
  冷: 'cold',
  较冷: 'fairlyCold',
  寒冷: 'veryCold',
  热: 'hot',
  炎热: 'veryHot',
  较不舒适: 'uncomfortable',
  舒适: 'comfortable',
  较舒适: 'fairlyComfortable',
  良: 'good',
  一般: 'average',
  湿滑: 'slippery',
  不宜: 'no',
  无中暑风险: 'noHeatRisk',
  保湿: 'moisturize',
  差: 'poor',
  较好: 'fairlyGood',
  不需要: 'notNeeded',
  需要: 'needed',
  弱: 'weak',
  较弱: 'fairlyWeak',
  中等: 'moderate',
  强: 'strong',
  很强: 'veryStrong',
  最弱: 'weakest',
  带伞: 'umbrella',
  干燥: 'dry',
}

export function weatherConditionKey(value: string): string | null {
  return WEATHER_CONDITION_KEYS[value.trim()] ?? null
}

export function weatherAirQualityKey(value: string): string | null {
  return WEATHER_AIR_QUALITY_KEYS[value.trim()] ?? null
}

export function weatherLifeIndexKey(value: string): string | null {
  const normalized = value.trim()
  if (WEATHER_LIFE_INDEX_ALIASES[normalized]) {
    return WEATHER_LIFE_INDEX_ALIASES[normalized]
  }
  if (WEATHER_LIFE_INDEX_KEYS[normalized]) {
    return WEATHER_LIFE_INDEX_KEYS[normalized]
  }
  for (const [key, label] of Object.entries(WEATHER_LIFE_INDEX_KEYS)) {
    if (normalized.startsWith(key)) return label
  }
  for (const [name, label] of Object.entries(WEATHER_LIFE_INDEX_ALIASES)) {
    if (normalized.startsWith(name)) return label
  }
  return null
}

export function weatherLifeIndexLevelKey(value: string): string | null {
  return WEATHER_LIFE_LEVEL_KEYS[value.trim()] ?? null
}

export function weatherAirQualityLevelKey(level: number | null): string | null {
  if (level === null || !Number.isFinite(level)) return null
  if (level <= 1) return 'excellent'
  if (level <= 2) return 'good'
  if (level <= 3) return 'light'
  if (level <= 4) return 'moderate'
  if (level <= 5) return 'heavy'
  return 'severe'
}

function recordOf(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' ? (input as Record<string, unknown>) : {}
}

function textOf(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function numberOf(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function httpUrlOf(value: unknown): string | undefined {
  const url = textOf(value)
  return /^https?:\/\//i.test(url) ? url : undefined
}

function normalizeLocation(input: unknown): WeatherLocation {
  const source = recordOf(input)
  return {
    name: textOf(source.name),
    province: textOf(source.province),
    city: textOf(source.city),
    county: textOf(source.county),
  }
}

function normalizeColors(input: unknown): string[] {
  if (!Array.isArray(input)) return []
  return input.flatMap((item) => {
    const color = textOf(item)
    return /^#[0-9a-f]{3,8}$/i.test(color) ? [color] : []
  })
}

export function normalizeWeatherCity(input?: string | null): string {
  const value = (input ?? '').trim().replace(/\s+/g, ' ')
  return value ? value.slice(0, 40) : DEFAULT_WEATHER_CITY
}

export function weatherEndpoint(api: string | undefined, city: string): string {
  const query = encodeURIComponent(normalizeWeatherCity(city))
  return `${sixtyEndpoint(api, '/v2/weather')}?query=${query}`
}

export function weatherForecastEndpoint(
  api: string | undefined,
  city: string,
  days = 7,
): string {
  const query = encodeURIComponent(normalizeWeatherCity(city))
  const safeDays = Math.min(8, Math.max(1, Math.trunc(days)))
  return `${sixtyEndpoint(api, '/v2/weather/forecast')}?query=${query}&days=${safeDays}`
}

export function normalizeWeather(
  input: unknown,
  unknownCondition = translateCurrentWidgetMessage(
    'weather',
    'conditions.unknown',
  ),
): WeatherNow {
  const root = recordOf(input)
  const weather = recordOf(root.weather)
  const air = recordOf(root.air_quality)
  const sun = recordOf(root.sunrise)
  const aqi = numberOf(air.aqi)
  const lifeIndices = Array.isArray(root.life_indices)
    ? root.life_indices.flatMap((item) => {
        const source = recordOf(item)
        const name = textOf(source.name)
        if (!name) return []
        return [
          {
            key: textOf(source.key),
            name,
            level: textOf(source.level),
            description: textOf(source.description),
          },
        ]
      })
    : []

  return {
    location: normalizeLocation(root.location),
    error: textOf(root.error) || textOf(weather.error) || undefined,
    condition: textOf(weather.condition, unknownCondition),
    conditionCode: textOf(weather.condition_code),
    temperature: numberOf(weather.temperature),
    humidity: numberOf(weather.humidity),
    pressure: numberOf(weather.pressure),
    precipitation: numberOf(weather.precipitation),
    windDirection: textOf(weather.wind_direction),
    windPower: textOf(weather.wind_power),
    icon: httpUrlOf(weather.weather_icon),
    colors: normalizeColors(weather.weather_colors),
    updated: textOf(weather.updated) || undefined,
    updatedAt: numberOf(weather.updated_at) ?? undefined,
    airQuality:
      aqi === null
        ? undefined
        : {
            aqi,
            level: numberOf(air.level),
            quality: textOf(air.quality),
            pm25: numberOf(air.pm25),
          },
    sunrise: textOf(sun.sunrise_desc) || textOf(sun.sunrise) || undefined,
    sunset: textOf(sun.sunset_desc) || textOf(sun.sunset) || undefined,
    lifeIndices,
  }
}

function normalizeHourly(input: unknown): WeatherHour[] {
  if (!Array.isArray(input)) return []
  return input.slice(0, 24).flatMap((item) => {
    const source = recordOf(item)
    const datetime = textOf(source.datetime)
    if (!datetime) return []
    return [
      {
        datetime,
        temperature: numberOf(source.temperature),
        condition: textOf(source.condition),
        icon: httpUrlOf(source.weather_icon),
      },
    ]
  })
}

function normalizeDaily(input: unknown): WeatherDay[] {
  if (!Array.isArray(input)) return []
  return input.slice(0, 8).flatMap((item) => {
    const source = recordOf(item)
    const date = textOf(source.date)
    if (!date) return []
    return [
      {
        date,
        dayCondition: textOf(source.day_condition),
        nightCondition: textOf(source.night_condition),
        maxTemperature: numberOf(source.max_temperature),
        minTemperature: numberOf(source.min_temperature),
        dayIcon: httpUrlOf(source.day_weather_icon),
        nightIcon: httpUrlOf(source.night_weather_icon),
        aqi: numberOf(source.aqi),
        airQuality: textOf(source.air_quality),
      },
    ]
  })
}

export function normalizeWeatherForecast(input: unknown): WeatherForecast {
  const root = recordOf(input)
  return {
    location: normalizeLocation(root.location),
    hourly: normalizeHourly(root.hourly_forecast),
    daily: normalizeDaily(root.daily_forecast),
  }
}

function parseWeatherDateTime(value: string): number | null {
  const match = value.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{1,2}))?/,
  )
  if (!match) return null
  const timestamp = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4] ?? 0),
    Number(match[5] ?? 0),
  ).getTime()
  return Number.isFinite(timestamp) ? timestamp : null
}

export function pickUpcomingHours(
  hours: WeatherHour[],
  now = Date.now(),
  count = 8,
): WeatherHour[] {
  const upcoming = hours.filter((hour) => {
    const timestamp = parseWeatherDateTime(hour.datetime)
    return timestamp === null || timestamp >= now - 60 * 60 * 1000
  })
  return (upcoming.length ? upcoming : hours).slice(0, Math.max(0, count))
}

export function formatWeatherTemperature(value: number | null): string {
  return value === null ? '--°' : `${Math.round(value)}°`
}

export function formatWeatherDay(
  value: string,
  index: number,
  locale = 'zh-CN',
  translate?: (key: string) => string,
): string {
  const dayKey =
    index === 0 ? 'today' : index === 1 ? 'tomorrow' : index === 2 ? 'dayAfterTomorrow' : null
  if (dayKey) {
    return (
      translate?.(dayKey) ??
      translateCurrentWidgetMessage('weather', `days.${dayKey}`)
    )
  }
  const timestamp = parseWeatherDateTime(value)
  if (timestamp === null) return value.slice(5) || value
  return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(timestamp))
}

export function formatWeatherHour(
  value: string,
  suffix = translateCurrentWidgetMessage('weather', 'units.hour'),
): string {
  const match = value.match(/(\d{1,2}):(\d{1,2})/)
  return match ? `${match[1].padStart(2, '0')}${suffix}` : value
}

export function formatWeatherUpdated(
  updatedAt?: number,
  updated?: string,
  locale = 'zh-CN',
): string {
  if (updatedAt && Number.isFinite(updatedAt)) {
    const date = new Date(updatedAt)
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat(locale, {
        hour: '2-digit',
        minute: '2-digit',
      }).format(date)
    }
  }
  const match = (updated ?? '').match(/(\d{1,2}):(\d{1,2})/)
  return match ? `${match[1].padStart(2, '0')}:${match[2].padStart(2, '0')}` : ''
}

export function weatherGradient(colors: string[]): string | undefined {
  const safe = normalizeColors(colors).slice(0, 3)
  if (safe.length === 0) return undefined
  if (safe.length === 1) return safe[0]
  return `linear-gradient(135deg, ${safe.join(', ')})`
}

export function weatherAqiTone(
  quality: string,
  level: number | null,
): string {
  if (level !== null && level <= 1) return 'text-emerald-500'
  if (level !== null && level <= 2) return 'text-lime-500'
  if (level !== null && level <= 3) return 'text-amber-500'
  if (level !== null && level <= 4) return 'text-orange-500'
  if (quality.includes('优')) return 'text-emerald-500'
  if (quality.includes('良')) return 'text-lime-500'
  if (quality.includes('轻度')) return 'text-amber-500'
  if (quality.includes('中度')) return 'text-orange-500'
  return 'text-red-500'
}
