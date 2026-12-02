import { describe, expect, it } from 'vitest'
import {
  bmiCategory,
  calculateBmi,
  calculateBmr,
  calculateBodyFat,
  convertArea,
  convertDataSize,
  convertLength,
  convertTemperature,
  convertWeight,
  countdownDays,
  formatConvertedValue,
  generatePassword,
} from '@/lib/model/widgets/local-tools'

describe('随机密码', () => {
  it('生成长度正确的密码', () => {
    expect(generatePassword({ length: 20, lowercase: true, uppercase: true, numbers: true, symbols: true })).toHaveLength(20)
  })

  it('只包含启用的字符集', () => {
    const password = generatePassword({
      length: 32,
      lowercase: true,
      uppercase: false,
      numbers: false,
      symbols: false,
    })
    expect(password).toMatch(/^[a-z]+$/)
  })

  it('没有启用任何字符集时回退到小写', () => {
    const password = generatePassword({
      length: 12,
      lowercase: false,
      uppercase: false,
      numbers: false,
      symbols: false,
    })
    expect(password).toMatch(/^[a-z]+$/)
  })
})

describe('倒数日', () => {
  it('计算今天为 0 天', () => {
    expect(countdownDays(new Date())).toBe(0)
  })

  it('计算未来日期为正数', () => {
    const future = new Date()
    future.setDate(future.getDate() + 7)
    expect(countdownDays(future)).toBe(7)
  })
})

describe('单位换算', () => {
  it('长度换算', () => {
    expect(convertLength(1, 'km', 'm')).toBe(1000)
    expect(convertLength(100, 'cm', 'm')).toBe(1)
    expect(convertLength(1, 'm', 'chi')).toBe(3)
    expect(convertLength(1, 'chi', 'cm')).toBeCloseTo(33.3333333333)
  })

  it('重量换算', () => {
    expect(convertWeight(1, 'kg', 'g')).toBe(1000)
    expect(convertWeight(1, 'jin', 'g')).toBe(500)
    expect(convertWeight(1, 'liang', 'g')).toBe(50)
    expect(convertWeight(1, 'ton', 'kg')).toBe(1000)
  })

  it('面积换算', () => {
    expect(convertArea(1, 'hectare', 'sqm')).toBe(10000)
    expect(convertArea(1, 'sqkm', 'hectare')).toBe(100)
    expect(convertArea(1, 'mu', 'sqm')).toBeCloseTo(666.6666666667)
    expect(convertArea(1, 'sqft', 'sqm')).toBeCloseTo(0.09290304)
  })

  it('数据换算', () => {
    expect(convertDataSize(1, 'kb', 'b')).toBe(1024)
    expect(convertDataSize(1, 'gb', 'mb')).toBe(1024)
    expect(convertDataSize(1, 'tb', 'gb')).toBe(1024)
  })

  it('温度换算', () => {
    expect(convertTemperature(0, 'c', 'f')).toBe(32)
    expect(convertTemperature(32, 'f', 'c')).toBe(0)
    expect(convertTemperature(0, 'c', 'k')).toBeCloseTo(273.15)
  })

  it('格式化换算结果', () => {
    expect(formatConvertedValue(1 / 3)).toBe('0.3333333333')
    expect(formatConvertedValue(0)).toBe('0')
    expect(formatConvertedValue(Number.NaN)).toBe('—')
    expect(formatConvertedValue(9.5367431640625e-7)).toBe('9.536743e-7')
  })
})

describe('身体指标', () => {
  it('计算 BMI', () => {
    expect(calculateBmi(65, 170)).toBeCloseTo(22.49, 2)
    expect(calculateBmi(0, 170)).toBe(0)
  })

  it('计算体脂率', () => {
    expect(calculateBodyFat(22.49, 30, 'male')).toBeCloseTo(17.69, 1)
    expect(calculateBodyFat(22.49, 30, 'female')).toBeCloseTo(28.49, 1)
  })

  it('计算基础代谢率', () => {
    expect(
      calculateBmr({ heightCm: 170, weightKg: 65, age: 30, sex: 'male' }),
    ).toBeCloseTo(1567.5, 1)
    expect(
      calculateBmr({ heightCm: 170, weightKg: 65, age: 30, sex: 'female' }),
    ).toBeCloseTo(1401.5, 1)
  })

  it('划分 BMI 等级', () => {
    expect(bmiCategory(18).label).toBe('偏瘦')
    expect(bmiCategory(22).label).toBe('正常')
    expect(bmiCategory(26).label).toBe('偏胖')
    expect(bmiCategory(30).label).toBe('肥胖')
    expect(bmiCategory(0).label).toBe('请输入数据')
  })
})
