import Link from 'next/link'
import { APP_NAME } from '@/lib/constants'

/** מעטפת פשוטה לדפי הנחיתה (רכיב שרת — כל הטקסט נשלח ב-HTML לגוגל). */
export function SeoShell({ crumbs, children }: { crumbs: { href?: string; label: string }[]; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50 via-white to-amber-50 text-slate-800">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <Link href="/" className="font-[family-name:var(--font-display)] text-xl font-bold text-violet-700">
          {APP_NAME}
        </Link>
        <Link href="/learn" className="rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-violet-700">
          כניסה למשחקים
        </Link>
      </header>
      <nav aria-label="פירורי לחם" className="mx-auto max-w-5xl px-4 text-sm text-slate-500">
        <ol className="flex flex-wrap gap-1">
          {crumbs.map((c, i) => (
            <li key={i} className="flex items-center gap-1">
              {i > 0 && <span aria-hidden>‹</span>}
              {c.href ? <Link href={c.href} className="hover:text-violet-700 hover:underline">{c.label}</Link> : <span>{c.label}</span>}
            </li>
          ))}
        </ol>
      </nav>
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-6">{children}</main>
      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">
        <Link href="/games" className="hover:underline">כל משחקי הלימוד</Link>
        {' · '}
        <Link href="/courses/6966" className="hover:underline">מבחן מה״ט בטיחות</Link>
        {' · '}
        <Link href="/courses/6902" className="hover:underline">סטטיקה ולימודי מבנים</Link>
        <p className="mt-2">© {APP_NAME} — לומדים תוך כדי משחק, בחינם</p>
      </footer>
    </div>
  )
}

export function SampleQuestions({ samples }: { samples: { prompt: string; options: string[]; answer: string }[] }) {
  if (!samples.length) return null
  return (
    <ol className="grid gap-3 sm:grid-cols-2">
      {samples.map((q, i) => (
        <li key={i} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="mb-2 font-semibold">{q.prompt}</p>
          <ul className="grid grid-cols-2 gap-1 text-sm">
            {q.options.map((o) => (
              <li key={o} className={o === q.answer ? 'rounded-lg bg-emerald-50 px-2 py-1 font-semibold text-emerald-700' : 'rounded-lg bg-slate-50 px-2 py-1'}>
                {o}{o === q.answer && ' ✓'}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  )
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}
