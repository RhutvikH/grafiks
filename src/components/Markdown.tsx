import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { glossaryById, glossaryByTerm } from '@/content/glossary'
import { TermHover } from '@/components/TermHover'

function expandGlossary(md: string): string {
  return md.replace(/\{\{([^}]+)\}\}/g, (_, raw: string) => {
    const key = raw.trim()
    const asId = key.toLowerCase().replace(/\s+/g, '-')
    const g = glossaryById(asId) ?? glossaryById(key) ?? glossaryByTerm(key)
    if (!g) return raw
    return `[${raw}](glossary:${g.id})`
  })
}

export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-foundry">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          a: ({ href, children: label }) => {
            if (href?.startsWith('glossary:')) {
              return <TermHover id={href.slice('glossary:'.length)}>{label}</TermHover>
            }
            const external = href?.startsWith('http')
            return (
              <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}>
                {label}
              </a>
            )
          },
        }}
      >
        {expandGlossary(children)}
      </ReactMarkdown>
    </div>
  )
}
