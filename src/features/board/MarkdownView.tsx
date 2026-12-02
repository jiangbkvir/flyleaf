import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export function MarkdownView({ content }: { content: string }) {
  if (!content.trim()) {
    return (
      <p className="px-1 py-6 text-center text-xs text-fg-subtle">
        暂无内容，点击「编辑」开始记录。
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
