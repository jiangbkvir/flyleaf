import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  isValidChinaMobile,
  maskPhone,
  normalizePhoneInput,
  parsePhoneDatabase,
} from '@/widgets/components/phone-lookup/phone-db'

function fixtureDatabase(): Uint8Array {
  const record = new TextEncoder().encode('测试省|测试市|100000|010\0')
  const indexOffset = 8 + record.byteLength
  const bytes = new Uint8Array(indexOffset + 9)
  const view = new DataView(bytes.buffer)
  view.setInt32(4, indexOffset, true)
  bytes.set(record, 8)
  view.setInt32(indexOffset, 1380013, true)
  view.setInt32(indexOffset + 4, 8, true)
  view.setInt8(indexOffset + 8, 1)
  return bytes
}

describe('手机号输入与脱敏', () => {
  it('接受空格、连字符、全角数字和常见国家区号', () => {
    expect(normalizePhoneInput('138 0013 8000')).toBe('13800138000')
    expect(normalizePhoneInput('+86 138-0013-8000')).toBe('13800138000')
    expect(normalizePhoneInput('0086 13800138000')).toBe('13800138000')
    expect(normalizePhoneInput('＋８６　１３８００１３８０００')).toBe(
      '13800138000',
    )
  })

  it('校验中国大陆手机号并隐藏中间四位', () => {
    expect(isValidChinaMobile('13800138000')).toBe(true)
    expect(isValidChinaMobile('12800138000')).toBe(false)
    expect(isValidChinaMobile('1380013800')).toBe(false)
    expect(maskPhone('13800138000')).toBe('138****8000')
  })
})

describe('phone.dat 解析', () => {
  it('按号段索引返回记录和运营商', () => {
    const database = parsePhoneDatabase(fixtureDatabase())

    expect(database.entryCount).toBe(1)
    expect(database.lookup('13800138000')).toEqual({
      phone: '13800138000',
      carrier: 1,
      province: '测试省',
      city: '测试市',
      zipCode: '100000',
      areaCode: '010',
    })
    expect(database.lookup('99999999999')).toBeNull()
  })

  it('拒绝过短、索引越界与索引长度异常的数据', () => {
    expect(() => parsePhoneDatabase(new Uint8Array(4))).toThrow(/过短/)

    const outOfRange = new Uint8Array(8)
    new DataView(outOfRange.buffer).setInt32(4, 99, true)
    expect(() => parsePhoneDatabase(outOfRange)).toThrow(/索引位置无效/)

    const badLength = new Uint8Array(19)
    new DataView(badLength.buffer).setInt32(4, 9, true)
    expect(() => parsePhoneDatabase(badLength)).toThrow(/索引长度无效/)
  })

  it('真实离线号段库可覆盖三大运营商与多地区样例', () => {
    const bytes = readFileSync(
      join(
        process.cwd(),
        'src/widgets/components/phone-lookup/phone.dat',
      ),
    )
    expect(bytes.byteLength).toBe(4_665_431)
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(
      '5858836c6a472a706a690a55419d589ccbcd9e72721852642280d9e10e379bc2',
    )

    const database = parsePhoneDatabase(bytes)
    expect(database.entryCount).toBe(517_259)
    expect(database.lookup('13800138000')).toMatchObject({
      carrier: 1,
      province: '北京',
      city: '北京',
      zipCode: '100000',
      areaCode: '010',
    })
    expect(database.lookup('18500131221')).toMatchObject({
      carrier: 2,
      province: '北京',
      city: '北京',
    })
    expect(database.lookup('13308989997')).toMatchObject({
      carrier: 3,
      province: '西藏',
      city: '拉萨',
      zipCode: '850000',
      areaCode: '0891',
    })
    expect(database.lookup('15211470001')).toMatchObject({
      carrier: 1,
      province: '湖南',
      city: '衡阳',
      zipCode: '421000',
      areaCode: '0734',
    })
    expect(database.lookup('10000000000')).toBeNull()
  })
})
