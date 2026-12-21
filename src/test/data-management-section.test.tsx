import { createRef } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const runtime = vi.hoisted(() => ({ extensionBuild: false }))

vi.mock('@/lib/platform/runtime', () => ({
  get IS_EXTENSION_BUILD() {
    return runtime.extensionBuild
  },
  STATIC_MODE: false,
}))

import { DataManagementSection } from '../features/settings/general/DataManagementSection'

function renderSection(loading = false) {
  const fileRef = createRef<HTMLInputElement>()
  const chromeFileRef = createRef<HTMLInputElement>()
  return render(
    <DataManagementSection
      fileRef={fileRef}
      chromeFileRef={chromeFileRef}
      onFileChange={vi.fn()}
      onChromeFileChange={vi.fn()}
      onBrowserBookmarks={vi.fn()}
      browserBookmarksLoading={loading}
      onDownloadBackup={vi.fn()}
    />,
  )
}

beforeEach(() => {
  runtime.extensionBuild = false
})

afterEach(() => {
  cleanup()
})

describe('数据管理中的浏览器书签入口', () => {
  it('网站版隐藏一键导入入口并保留 HTML 文件导入', () => {
    renderSection()

    expect(
      screen.queryByRole('button', { name: '一键导入浏览器书签' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '导入 Chrome 书签' }),
    ).toBeInTheDocument()
  })

  it('扩展版显示入口，加载书签期间禁用重复点击', () => {
    runtime.extensionBuild = true
    const view = renderSection()

    expect(
      screen.getByRole('button', { name: '一键导入浏览器书签' }),
    ).toBeEnabled()
    expect(
      screen.getByText(/该权限不会自动启用/),
    ).toBeInTheDocument()

    view.unmount()
    renderSection(true)
    expect(
      screen.getByRole('button', { name: '一键导入浏览器书签' }),
    ).toBeDisabled()
  })
})
