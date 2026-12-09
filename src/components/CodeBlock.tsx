import { useEffect, useState } from 'react'
import type { Lang } from '@/content/types'

const SHIKI_LANG: Record<Lang | 'pseudo', 'python' | 'c' | 'cpp'> = {
  python: 'python',
  c: 'c',
  cpp: 'cpp',
  pseudo: 'python',
}

let highlighterPromise: Promise<{
  codeToHtml: (code: string, opts: { lang: string; theme: string }) => string
}> | null = null

function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = import('shiki').then(({ createHighlighter }) =>
      createHighlighter({
        themes: ['github-dark'],
        langs: ['python', 'c', 'cpp'],
      }),
    )
  }
  return highlighterPromise
}

export function CodeBlock({
  code,
  lang,
}: {
  code: string
  lang: Lang | 'pseudo'
}) {
  const [html, setHtml] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    void getHighlighter().then((hl) => {
      if (!live) return
      setHtml(hl.codeToHtml(code, { lang: SHIKI_LANG[lang], theme: 'github-dark' }))
    })
    return () => {
      live = false
    }
  }, [code, lang])

  if (!html) {
    return (
      <pre className="overflow-auto rounded-lg border border-line bg-[#0d1117] p-4 font-mono text-[12.5px] leading-relaxed text-text">
        <code>{code}</code>
      </pre>
    )
  }
  return (
    <div
      className="overflow-auto rounded-lg border border-line text-[12.5px] leading-relaxed [&>pre]:m-0 [&>pre]:bg-[#0d1117] [&>pre]:p-4"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
