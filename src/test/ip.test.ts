import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  fetchCurrentIp,
  fetchCurrentIpDetails,
  ipLookupLanguage,
  ipWhoEndpoint,
  isValidIp,
  normalizeCurrentIp,
  normalizeIpDetails,
  normalizeIpInput,
} from '@/lib/api/ip'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

describe('IP 地址输入校验', () => {
  it.each([
    '192.168.0.1',
    '255.255.255.255',
    '0.0.0.0',
    '::',
    '::1',
    '2001:db8::1',
    '1::',
    '::ffff:192.0.2.1',
    '1:2:3:4:5:6:192.0.2.1',
    '[2001:db8::1]',
  ])('接受有效地址 %s', (value) => {
    expect(isValidIp(value)).toBe(true)
  })

  it.each([
    '',
    '256.1.1.1',
    '01.2.3.4',
    '1.2.3',
    '1.2.3.4/24',
    'example.com',
    ':1:2:3:4:5:6:7',
    '1:2:3:4:5:6:7',
    '1:2:3:4:5:6:7:8:9',
    '1::2::3',
    '1:2:3:4:5:6::192.0.2.1',
    '::ffff:192.0.2.999',
    '::ffff:192.0.2.1:2',
  ])('拒绝无效地址 %s', (value) => {
    expect(isValidIp(value)).toBe(false)
  })

  it('去掉首尾空白和方括号', () => {
    expect(normalizeIpInput('  [2001:db8::1]  ')).toBe('2001:db8::1')
  })
})

describe('IP 接口归一化', () => {
  it('支持 60s 的字符串与 data 包装格式', () => {
    expect(normalizeCurrentIp(' 8.8.8.8 ')).toBe('8.8.8.8')
    expect(normalizeCurrentIp({ data: { ip: '2001:db8::1' } })).toBe(
      '2001:db8::1',
    )
  })

  it('拒绝缺失或非法的当前 IP', () => {
    expect(() => normalizeCurrentIp({ data: {} })).toThrow(/未返回有效的 IP/)
    expect(() => normalizeCurrentIp({ ip: 'example.com' })).toThrow(
      /未返回有效的 IP/,
    )
  })

  it('归一化 ipwho.is 的归属地字段', () => {
    expect(
      normalizeIpDetails({
        ip: '2001:db8::1',
        success: true,
        type: 'IPv6',
        continent: '亚洲',
        country: '中国',
        region: '北京',
        city: '北京',
        postal: '100000',
        latitude: 39.9,
        longitude: '116.4',
        connection: {
          asn: '4808',
          org: '中国联通',
          isp: '中国联通北京',
        },
        timezone: { id: 'Asia/Shanghai' },
      }),
    ).toEqual({
      ip: '2001:db8::1',
      type: 'IPv6',
      continent: '亚洲',
      country: '中国',
      region: '北京',
      city: '北京',
      postal: '100000',
      latitude: 39.9,
      longitude: 116.4,
      timezone: 'Asia/Shanghai',
      asn: 4808,
      org: '中国联通',
      isp: '中国联通北京',
    })
  })

  it('把接口失败和无效 IP 转成可展示错误', () => {
    expect(() =>
      normalizeIpDetails({ success: false, message: '查询额度已用完' }),
    ).toThrow('IP 归属地查询失败')
    expect(() =>
      normalizeIpDetails({ ip: 'not-an-ip', success: true }),
    ).toThrow(/无效的 IP/)
  })

  it('按语言和地址生成 ipwho.is 接口地址', () => {
    expect(ipLookupLanguage('en-US')).toBe('en')
    expect(ipLookupLanguage('ja-JP')).toBe('ja')
    expect(ipLookupLanguage('zh-TW')).toBe('zh-CN')
    expect(ipWhoEndpoint('[2001:db8::1]', 'ja-JP')).toBe(
      'https://ipwho.is/2001:db8::1?lang=ja',
    )
  })
})

describe('IP 查询请求', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('获取当前 IP 后向 ipwho.is 查询真实归属地', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === 'https://api.diaomao.icu/v2/ip') {
        return jsonResponse({
          code: 200,
          data: { ip: '8.8.8.8' },
        })
      }
      if (url === 'https://ipwho.is/8.8.8.8?lang=zh-CN') {
        return jsonResponse({
          ip: '8.8.8.8',
          success: true,
          type: 'IPv4',
          country: '美国',
          city: '山景城',
          connection: { asn: 15169, isp: 'Google LLC' },
          timezone: { id: 'America/Los_Angeles' },
        })
      }
      throw new Error(`Unexpected request: ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchCurrentIp(undefined)).resolves.toBe('8.8.8.8')
    const result = await fetchCurrentIpDetails(undefined, 'zh-CN')

    expect(result.ip).toBe('8.8.8.8')
    expect(result.details?.city).toBe('山景城')
    expect(fetchMock.mock.calls.map(([input]) => String(input))).toEqual([
      'https://api.diaomao.icu/v2/ip',
      'https://api.diaomao.icu/v2/ip',
      'https://ipwho.is/8.8.8.8?lang=zh-CN',
    ])
  })

  it('归属地失败时仍保留已获取的当前 IP', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(jsonResponse({ data: { ip: '1.1.1.1' } }))
        .mockResolvedValueOnce(
          jsonResponse({ success: false, message: '归属地服务不可用' }),
        ),
    )

    await expect(fetchCurrentIpDetails(undefined, 'zh-CN')).resolves.toEqual({
      ip: '1.1.1.1',
      details: null,
      detailError: 'IP 归属地查询失败',
    })
  })
})

describe('扩展访问权限', () => {
  it('声明 ipwho.is 主机权限', () => {
    const manifest = JSON.parse(
      readFileSync(join(process.cwd(), 'extension/manifest.json'), 'utf8'),
    ) as { host_permissions?: string[] }
    expect(manifest.host_permissions).toContain('https://ipwho.is/*')
  })
})
