import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'

/**
 * Renders assistant/user message text as Markdown + LaTeX (KaTeX).
 * Supports GFM, \(...\), \[...\], $...$, and $$...$$.
 */
export default function MarkdownMessage({ content, streaming = false }) {
  const text = content || (streaming ? '…' : '')

  if (!text) return null

  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          a: ({ node, ...props }) => (
            <a {...props} target="_blank" rel="noreferrer noopener" />
          ),
        }}
      >
        {text}
      </ReactMarkdown>
      {streaming && <span className="cursor" aria-hidden="true" />}
    </div>
  )
}
