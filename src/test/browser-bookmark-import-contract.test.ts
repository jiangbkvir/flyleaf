import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

function read(path: string) {
  return readFileSync(join(process.cwd(), path), 'utf8')
}

const manifest = JSON.parse(read('extension/manifest.json')) as {
  permissions?: string[]
  optional_permissions?: string[]
}

const privacySource = read('public/privacy-locale.js')
const listing = JSON.parse(read('store/listing.json')) as {
  locales: Record<string, { description: string }>
}

describe('浏览器书签导入的权限与隐私契约', () => {
  it('书签权限仅在扩展中按需申请，不申请历史、标签页或 Cookie 读取权限', () => {
    expect(manifest.optional_permissions).toContain('bookmarks')
    expect(manifest.permissions).not.toContain('bookmarks')
    expect(manifest.permissions).not.toContain('history')
    expect(manifest.permissions).not.toContain('tabs')
    expect(manifest.permissions).not.toContain('cookies')
    expect(manifest.optional_permissions).not.toContain('history')
    expect(manifest.optional_permissions).not.toContain('tabs')
    expect(manifest.optional_permissions).not.toContain('cookies')
  })

  it('四语隐私政策都声明主动授权、可选导入与权限撤销', () => {
    expect(privacySource.match(/accessBookmarks:/g)).toHaveLength(4)
    expect(privacySource.match(/bookmarkImport:/g)).toHaveLength(4)
    expect(privacySource.match(/history:/g)).toHaveLength(4)

    expect(privacySource).toContain('主动点击“一键导入浏览器书签”并授权后')
    expect(privacySource).toContain('主動點擊「一鍵匯入瀏覽器書籤」並授權後')
    expect(privacySource).toContain('only after you select “Import browser bookmarks” and grant permission')
    expect(privacySource).toContain('読み込む操作を選択して許可した場合に限り')

    expect(privacySource).toContain('撤销书签权限')
    expect(privacySource).toContain('撤銷書籤權限')
    expect(privacySource).toContain('revoke bookmark access')
    expect(privacySource).toContain('ブックマーク権限は Chrome の拡張機能の詳細からいつでも取り消せます')
  })

  it('四语隐私政策声明未勾选数据不写入、不上传', () => {
    expect(privacySource).toContain('未在合并预览中勾选的书签不会写入扉页，也不会上传')
    expect(privacySource).toContain('未在合併預覽中勾選的書籤不會寫入扉頁，也不會上傳')
    expect(privacySource).toContain('Bookmarks that you do not select in the merge preview are never written to Flyleaf or uploaded.')
    expect(privacySource).toContain('統合プレビューで選択しなかったブックマークは Flyleaf に書き込まれず、アップロードされません')
  })

  it('扩展描述与商店描述都说明书签为可选导入能力', () => {
    const localeDescriptions = {
      'extension/_locales/zh_CN/messages.json': ['书签', '按需'],
      'extension/_locales/zh_TW/messages.json': ['書籤', '授權'],
      'extension/_locales/en/messages.json': ['bookmark', 'optional'],
      'extension/_locales/ja/messages.json': ['ブックマーク', '許可'],
    }

    Object.entries(localeDescriptions).forEach(([path, words]) => {
      const messages = JSON.parse(read(path)) as {
        extensionDescription: { message: string }
      }
      words.forEach((word) => {
        expect(messages.extensionDescription.message, path).toContain(word)
      })
    })

    expect(listing.locales['zh-CN'].description).toContain('bookmarks 是可选权限')
    expect(listing.locales['zh-TW'].description).toContain('bookmarks 是選用權限')
    expect(listing.locales['en-US'].description).toContain('bookmarks permission is optional')
    expect(listing.locales['ja-JP'].description).toContain('bookmarks 権限は任意')
  })
})
