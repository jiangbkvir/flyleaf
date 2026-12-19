import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useI18n } from '@/lib/i18n'

export function MarkdownView({ content }: { content: string }) {
  const { t } = useI18n()

  if (!content.trim()) {
    return (
      <p className="px-1 py-6 text-center text-xs text-fg-subtle">
        {t('widgets.board.markdownEmpty')}
      </p>
    )
  }
  return (
    <div className="md-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ children, href }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
