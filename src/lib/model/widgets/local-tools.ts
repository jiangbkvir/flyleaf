import { currentLocale, translateCurrentWidgetMessage } from '@/lib/i18n/current'

export interface PasswordOptions {
  length: number
  lowercase: boolean
  uppercase: boolean
  numbers: boolean
  symbols: boolean
}

const LOWER = 'abcdefghijklmnopqrstuvwxyz'
const UPPER = LOWER.toUpperCase()
const NUMBERS = '0123456789'
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.<>?'

export function generatePassword(options: PasswordOptions): string {
  const sets: string[] = []
  if (options.lowercase) sets.push(LOWER)
  if (options.uppercase) sets.push(UPPER)
  if (options.numbers) sets.push(NUMBERS)
  if (options.symbols) sets.push(SYMBOLS)
  const pool = sets.join('') || LOWER
  const length = Math.max(4, Math.min(64, Math.round(options.length) || 16))
  const random = new Uint32Array(length)
  crypto.getRandomValues(random)
  let result = ''
  for (const value of random) result += pool[value % pool.length]
  return result
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function countdownDays(target: Date | string): number {
  const end = startOfDay(target instanceof Date ? target : new Date(target))
  if (Number.isNaN(end.getTime())) return 0
  const start = startOfDay(new Date())
  return Math.round((end.getTime() - start.getTime()) / 86400000)
}

export type LengthUnit =
  | 'm'
  | 'km'
  | 'cm'
  | 'mm'
  | 'inch'
  | 'foot'
  | 'mile'
  | 'chi'
export type WeightUnit = 'kg' | 'g' | 'jin' | 'liang' | 'ton' | 'lb' | 'oz'
export type AreaUnit = 'sqm' | 'mu' | 'hectare' | 'sqkm' | 'sqft'
export type DataUnit = 'b' | 'kb' | 'mb' | 'gb' | 'tb'
export type TempUnit = 'c' | 'f' | 'k'

const LENGTH_TO_METER: Record<LengthUnit, number> = {
  m: 1,
  km: 1000,
  cm: 0.01,
  mm: 0.001,
  inch: 0.0254,
  foot: 0.3048,
  mile: 1609.344,
  chi: 1 / 3,
}

const WEIGHT_TO_KG: Record<WeightUnit, number> = {
  kg: 1,
  g: 0.001,
  jin: 0.5,
  liang: 0.05,
  ton: 1000,
  lb: 0.45359237,
  oz: 0.028349523125,
}

const AREA_TO_SQUARE_METER: Record<AreaUnit, number> = {
  sqm: 1,
  mu: 2000 / 3,
  hectare: 10000,
  sqkm: 1000000,
  sqft: 0.09290304,
}

const DATA_TO_BYTE: Record<DataUnit, number> = {
  b: 1,
  kb: 1024,
  mb: 1024 ** 2,
  gb: 1024 ** 3,
  tb: 1024 ** 4,
}

export function convertLength(value: number, from: LengthUnit, to: LengthUnit): number {
  return (value * LENGTH_TO_METER[from]) / LENGTH_TO_METER[to]
}

export function convertWeight(value: number, from: WeightUnit, to: WeightUnit): number {
  return (value * WEIGHT_TO_KG[from]) / WEIGHT_TO_KG[to]
}

export function convertArea(value: number, from: AreaUnit, to: AreaUnit): number {
  return (value * AREA_TO_SQUARE_METER[from]) / AREA_TO_SQUARE_METER[to]
}

export function convertDataSize(value: number, from: DataUnit, to: DataUnit): number {
  return (value * DATA_TO_BYTE[from]) / DATA_TO_BYTE[to]
}

export function convertTemperature(value: number, from: TempUnit, to: TempUnit): number {
  if (from === to) return value
  const celsius =
    from === 'c' ? value : from === 'f' ? ((value - 32) * 5) / 9 : value - 273.15
  if (to === 'c') return celsius
  if (to === 'f') return (celsius * 9) / 5 + 32
  return celsius + 273.15
}

export function formatConvertedValue(
  value: number,
  locale = currentLocale(),
): string {
  if (!Number.isFinite(value)) return '—'
  if (value === 0) return '0'
  const absolute = Math.abs(value)
  if (absolute >= 1e12 || absolute < 1e-6) {
    return value.toExponential(6).replace(/\.?0+e/, 'e')
  }
  return value.toLocaleString(locale, { maximumSignificantDigits: 10 })
}

export type HealthSex = 'male' | 'female'

export interface HealthInput {
  heightCm: number
  weightKg: number
  age: number
  sex: HealthSex
}

export function calculateBmi(weightKg: number, heightCm: number): number {
  if (weightKg <= 0 || heightCm <= 0) return 0
  const heightM = heightCm / 100
  return weightKg / (heightM * heightM)
}

export function calculateBodyFat(bmi: number, age: number, sex: HealthSex): number {
  if (bmi <= 0 || age <= 0) return 0
  return 1.2 * bmi + 0.23 * age - 10.8 * (sex === 'male' ? 1 : 0) - 5.4
}

export function calculateBmr(input: HealthInput): number {
  const { weightKg, heightCm, age, sex } = input
  if (weightKg <= 0 || heightCm <= 0 || age <= 0) return 0
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161)
}

export type BmiTone = 'low' | 'normal' | 'high' | 'obese' | 'muted'

type BmiTranslate = (key: `category.${BmiTone}`) => string

export function bmiCategory(
  bmi: number,
  translate?: BmiTranslate,
): { label: string; tone: BmiTone } {
  const category = (tone: BmiTone) => ({
    label:
      translate?.(`category.${tone}`) ??
      translateCurrentWidgetMessage('health', `category.${tone}`),
    tone,
  })
  if (bmi <= 0) return category('muted')
  if (bmi < 18.5) return category('low')
  if (bmi < 24) return category('normal')
  if (bmi < 28) return category('high')
  return category('obese')
}
