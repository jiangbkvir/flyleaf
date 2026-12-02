import { useEffect, useRef } from 'react'
import { Crepe } from '@milkdown/crepe'
import '@milkdown/crepe/theme/common/style.css'
import '@milkdown/crepe/theme/frame.css'
import { cn } from '@/lib/utils'

interface MarkdownEditorProps {
  value: string
  onChange: (markdown: string) => void
  onSubmit?: () => void
  onBlur?: () => void
  className?: string
}

const FEATURE_CONFIGS = {
  [Crepe.Feature.Placeholder]: {
    text: '开始记录… 输入 / 可以插入标题、列表、表格、代码块',
    mode: 'doc' as const,
  },
  [Crepe.Feature.Toolbar]: {
    boldLabel: '加粗',
    italicLabel: '斜体',
    strikethroughLabel: '删除线',
    codeLabel: '行内代码',
    linkLabel: '链接',
    latexLabel: '公式',
  },
  [Crepe.Feature.LinkTooltip]: {
    inputPlaceholder: '输入链接地址…',
    editButton: '编辑',
    removeButton: '移除',
    confirmButton: '确定',
  },
  [Crepe.Feature.BlockEdit]: {
    textGroup: {
      label: '文本',
      text: { label: '正文' },
      h1: { label: '标题 1' },
      h2: { label: '标题 2' },
      h3: { label: '标题 3' },
      h4: { label: '标题 4' },
      h5: { label: '标题 5' },
      h6: { label: '标题 6' },
      quote: { label: '引用' },
      divider: { label: '分割线' },
    },
    listGroup: {
      label: '列表',
      bulletList: { label: '无序列表' },
      orderedList: { label: '有序列表' },
      taskList: { label: '任务列表' },
    },
    advancedGroup: {
      label: '插入',
      image: null,
      codeBlock: { label: '代码块' },
      table: { label: '表格' },
      math: { label: '公式块' },
    },
  },
}

export default function MarkdownEditor({
  value,
  onChange,
  onSubmit,
  onBlur,
  className,
}: MarkdownEditorProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const initialValueRef = useRef(value)
  const onChangeRef = useRef(onChange)
  const onSubmitRef = useRef(onSubmit)
  const onBlurRef = useRef(onBlur)
  onChangeRef.current = onChange
  onSubmitRef.current = onSubmit
  onBlurRef.current = onBlur

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    let disposed = false
    let ready = false
    const crepe = new Crepe({
      root,
      defaultValue: initialValueRef.current,
      features: {
        [Crepe.Feature.ImageBlock]: false,
        [Crepe.Feature.TopBar]: false,
        [Crepe.Feature.AI]: false,
      },
      featureConfigs: FEATURE_CONFIGS,
    })

    crepe.on((listener) => {
      listener.markdownUpdated((_ctx, markdown) => {
        if (!disposed) onChangeRef.current(markdown)
      })
      listener.blur(() => {
        if (!disposed) onBlurRef.current?.()
      })
    })

    crepe
      .create()
      .then(() => {
        if (disposed) {
          crepe.destroy()
          return
        }
        ready = true
        let attempts = 0
        const focusEditor = () => {
          if (disposed || !root.isConnected) return
          const editor = root.querySelector<HTMLElement>('.ProseMirror')
          if (editor) {
            editor.focus({ preventScroll: true })
          }
          if (document.activeElement === editor || attempts >= 10) return
          attempts += 1
          window.requestAnimationFrame(focusEditor)
        }
        window.requestAnimationFrame(focusEditor)
      })
      .catch((error) => {
        console.error('Markdown editor failed to initialize', error)
      })

    return () => {
      disposed = true
      if (ready) crepe.destroy()
    }
  }, [])

  return (
    <div
      ref={rootRef}
      className={cn('memo-editor min-h-0', className)}
      onKeyDown={(event) => {
        if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
          event.preventDefault()
          event.stopPropagation()
          onSubmitRef.current?.()
        }
      }}
    />
  )
}
