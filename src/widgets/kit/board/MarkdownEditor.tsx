import { useEffect, useRef } from 'react'
import { Crepe } from '@milkdown/crepe'
import '@milkdown/crepe/theme/common/style.css'
import '@milkdown/crepe/theme/frame.css'
import {
  useI18n,
  type I18nRuntime,
  type MessageTranslator,
} from '@/lib/i18n'
import { cn } from '@/lib/utils'

interface MarkdownEditorProps {
  value: string
  onChange: (markdown: string) => void
  onSubmit?: () => void
  onBlur?: () => void
  className?: string
  translate?: MessageTranslator
}

function createFeatureConfigs(t: I18nRuntime['t']) {
  return {
    [Crepe.Feature.Placeholder]: {
      text: t('widgets.board.editor.placeholder'),
      mode: 'doc' as const,
    },
    [Crepe.Feature.Toolbar]: {
      boldLabel: t('widgets.board.editor.bold'),
      italicLabel: t('widgets.board.editor.italic'),
      strikethroughLabel: t('widgets.board.editor.strikethrough'),
      codeLabel: t('widgets.board.editor.inlineCode'),
      linkLabel: t('widgets.board.editor.link'),
      latexLabel: t('widgets.board.editor.formula'),
    },
    [Crepe.Feature.LinkTooltip]: {
      inputPlaceholder: t('widgets.board.editor.linkPlaceholder'),
      editButton: t('widgets.board.editor.edit'),
      removeButton: t('widgets.board.editor.remove'),
      confirmButton: t('widgets.board.editor.confirm'),
    },
    [Crepe.Feature.BlockEdit]: {
      textGroup: {
        label: t('widgets.board.editor.textGroup'),
        text: { label: t('widgets.board.editor.paragraph') },
        h1: { label: t('widgets.board.editor.heading1') },
        h2: { label: t('widgets.board.editor.heading2') },
        h3: { label: t('widgets.board.editor.heading3') },
        h4: { label: t('widgets.board.editor.heading4') },
        h5: { label: t('widgets.board.editor.heading5') },
        h6: { label: t('widgets.board.editor.heading6') },
        quote: { label: t('widgets.board.editor.quote') },
        divider: { label: t('widgets.board.editor.divider') },
      },
      listGroup: {
        label: t('widgets.board.editor.listGroup'),
        bulletList: { label: t('widgets.board.editor.bulletList') },
        orderedList: { label: t('widgets.board.editor.orderedList') },
        taskList: { label: t('widgets.board.editor.taskList') },
      },
      advancedGroup: {
        label: t('widgets.board.editor.insertGroup'),
        image: null,
        codeBlock: { label: t('widgets.board.editor.codeBlock') },
        table: { label: t('widgets.board.editor.table') },
        math: { label: t('widgets.board.editor.mathBlock') },
      },
    },
  }
}

export default function MarkdownEditor({
  value,
  onChange,
  onSubmit,
  onBlur,
  className,
  translate,
}: MarkdownEditorProps) {
  const i18n = useI18n()
  const { locale } = i18n
  const t = translate ?? i18n.t
  const rootRef = useRef<HTMLDivElement>(null)
  const valueRef = useRef(value)
  const onChangeRef = useRef(onChange)
  const onSubmitRef = useRef(onSubmit)
  const onBlurRef = useRef(onBlur)
  valueRef.current = value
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
      defaultValue: valueRef.current,
      features: {
        [Crepe.Feature.ImageBlock]: false,
        [Crepe.Feature.TopBar]: false,
        [Crepe.Feature.AI]: false,
      },
      featureConfigs: createFeatureConfigs(t),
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
  }, [locale, t])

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
