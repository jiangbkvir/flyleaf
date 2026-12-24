import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'
import { useDocumentMetadata } from '@/lib/i18n'

function MetadataHarness({
  title,
  description,
}: {
  title: string
  description: string
}) {
  useDocumentMetadata(title, description)
  return null
}

describe('useDocumentMetadata', () => {
  it('在提交阶段同步更新页面标题与描述', () => {
    const meta = document.createElement('meta')
    meta.name = 'description'
    document.head.append(meta)
    document.title = '扉页 Flyleaf'

    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)

    try {
      flushSync(() => {
        root.render(
          <MetadataHarness
            title="测试主人 · 扉页 Flyleaf"
            description="测试主人 的扉页主页"
          />,
        )
      })

      expect(document.title).toBe('测试主人 · 扉页 Flyleaf')
      expect(meta).toHaveAttribute('content', '测试主人 的扉页主页')
    } finally {
      flushSync(() => root.unmount())
      container.remove()
      meta.remove()
    }
  })
})
