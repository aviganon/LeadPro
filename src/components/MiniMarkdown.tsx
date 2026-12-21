import { Fragment, type ReactNode } from 'react'

/** Markdown מינימלי לדפי עזר: כותרות ##, רשימות -, **מודגש**, `נוסחה` (בכיוון LTR). טקסט רגיל נשאר כמו שהוא. */
function inline(text: string, key: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={`${key}-${i}`} className="font-bold text-foreground">{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`'))
      return <code key={`${key}-${i}`} dir="ltr" className="mx-0.5 inline-block rounded-md bg-[var(--sun)]/20 px-1.5 py-0.5 font-mono text-[0.92em] text-foreground">{part.slice(1, -1)}</code>
    return <Fragment key={`${key}-${i}`}>{part}</Fragment>
  })
}

export function MiniMarkdown({ text }: { text: string }) {
  const lines = text.split('\n')
  const out: ReactNode[] = []
  let list: ReactNode[] = []
  const flush = () => { if (list.length) { out.push(<ul key={`ul-${out.length}`} className="my-2 list-disc space-y-1 ps-5">{list}</ul>); list = [] } }
  lines.forEach((raw, i) => {
    const line = raw.trimEnd()
    if (line.startsWith('- ')) { list.push(<li key={i}>{inline(line.slice(2), `l${i}`)}</li>); return }
    flush()
    if (line.startsWith('## ')) out.push(<h4 key={i} className="mt-4 mb-1 font-display text-lg font-bold text-[var(--plum)] first:mt-0">{inline(line.slice(3), `h${i}`)}</h4>)
    else if (line.trim() === '') out.push(<div key={i} className="h-2" />)
    else out.push(<p key={i} className="my-1">{inline(line, `p${i}`)}</p>)
  })
  flush()
  return <div className="leading-relaxed">{out}</div>
}
